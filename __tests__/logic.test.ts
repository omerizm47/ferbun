import { lessonScore, comboBonusXp, lessonXp, storyPassed, storyPassMark } from '../src/utils/lessonScoring';
import { isUnitUnlocked, isUnitUnlockedById, isLessonUnlocked } from '../src/utils/unlock';
import { courses } from '../src/data/courses';
import { getExercisesForLesson, getLessonTeachCards, getOrderedExercisesForLesson } from '../src/data/exercises';
import { makeRapidFireCard, glossSenses } from '../src/utils/rapidFire';
import { pickKurmanjiVoice } from '../src/utils/speech';
import { upper, streakTierName } from '../src/i18n/content';
import { partOfSpeechLabel } from '../src/i18n/partOfSpeech';
import { STRINGS } from '../src/i18n/strings';
import { vocabulary } from '../src/data/vocabulary';
import { XP_PER_LESSON, XP_PER_PERFECT_LESSON } from '../src/theme';

describe('lesson scoring', () => {
  it('counts each missed exercise once, however many retries it took', () => {
    expect(lessonScore(6, 0)).toBe(100);
    expect(lessonScore(6, 1)).toBe(83);
    expect(lessonScore(6, 6)).toBe(0);
    expect(lessonScore(6, 99)).toBe(0);
    expect(lessonScore(0, 0)).toBe(100);
  });

  it('combo bonus is reachable in real lessons (4–7 exercises)', () => {
    const maxLessonLength = Math.max(...courses.flatMap((c) => c.units.flatMap((u) => u.lessons.map((l) => getExercisesForLesson(l.id).length))));
    expect(comboBonusXp(maxLessonLength)).toBeGreaterThan(0);
    expect(comboBonusXp(4)).toBe(0);
    expect(comboBonusXp(5)).toBe(3);
    expect(comboBonusXp(7)).toBe(5);
    expect(lessonXp(100, 0)).toBe(XP_PER_PERFECT_LESSON);
    expect(lessonXp(83, 5)).toBe(XP_PER_LESSON + 3);
  });

  it('a story quiz needs two thirds right', () => {
    expect(storyPassMark(3)).toBe(2);
    expect(storyPassed(0, 3)).toBe(false);
    expect(storyPassed(1, 3)).toBe(false);
    expect(storyPassed(2, 3)).toBe(true);
    expect(storyPassed(3, 3)).toBe(true);
    expect(storyPassed(0, 0)).toBe(true);
  });
});

describe('unlocking', () => {
  const none = () => false;
  const all = () => true;
  const doneUpTo = (courseIndex: number) => {
    const ids = new Set(courses.slice(0, courseIndex + 1).flatMap((c) => c.units.flatMap((u) => u.lessons.map((l) => l.id))));
    return (id: string) => ids.has(id);
  };

  it('regression: a new learner sees only the very first unit open', () => {
    const open = courses.flatMap((c, ci) => c.units.map((u, ui) => (isUnitUnlocked(ci, ui, none) ? u.id : null))).filter(Boolean);
    expect(open).toEqual([courses[0].units[0].id]);
  });

  it('the next course opens only after the whole previous course', () => {
    expect(isUnitUnlocked(1, 0, doneUpTo(0))).toBe(true);
    expect(isUnitUnlocked(2, 0, doneUpTo(0))).toBe(false);
    expect(isUnitUnlocked(2, 0, doneUpTo(1))).toBe(true);
  });

  it('within a unit, lessons open one after another', () => {
    const unit = courses[0].units[0];
    const first = new Set([unit.lessons[0].id]);
    expect(isLessonUnlocked(unit.lessons[0].id, none)).toBe(true);
    expect(isLessonUnlocked(unit.lessons[1].id, none)).toBe(false);
    expect(isLessonUnlocked(unit.lessons[1].id, (id) => first.has(id))).toBe(true);
    expect(isLessonUnlocked(courses[1].units[0].lessons[0].id, none)).toBe(false);
  });

  it('everything is open when everything is done; unknown ids are locked', () => {
    courses.forEach((c, ci) => c.units.forEach((_, ui) => expect(isUnitUnlocked(ci, ui, all)).toBe(true)));
    expect(isUnitUnlockedById('nope', all)).toBe(false);
    expect(isLessonUnlocked('nope', all)).toBe(false);
  });
});

describe('lesson content', () => {
  const lessons = courses.flatMap((c) => c.units.flatMap((u) => u.lessons));

  it('every writing answer is shown on the teach cards first (both languages)', () => {
    for (const lesson of lessons) {
      for (const lang of ['en', 'tr'] as const) {
        const taught = new Set(getLessonTeachCards(lesson.id, lang).map((c) => c.ku.toLowerCase()));
        for (const ex of getExercisesForLesson(lesson.id).filter((e) => e.type === 'writing')) {
          const answer = (Array.isArray(ex.correctAnswer) ? ex.correctAnswer[0] : ex.correctAnswer).toLowerCase();
          expect({ lesson: lesson.id, lang, answer, taught: taught.has(answer) }).toEqual({ lesson: lesson.id, lang, answer, taught: true });
        }
      }
    }
  });

  it('recognition exercises come before production ones', () => {
    const production = new Set(['translation', 'writing', 'fill_blank']);
    for (const lesson of lessons) {
      const types = getOrderedExercisesForLesson(lesson.id).map((e) => production.has(e.type));
      expect(types).toEqual([...types].sort((a, b) => Number(a) - Number(b)));
    }
  });
});

describe('rapid fire cards', () => {
  let seed = 42;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  it('glossSenses splits senses and drops parentheses', () => {
    expect(glossSenses('dost, arkadaş')).toEqual(new Set(['dost', 'arkadaş']));
    expect(glossSenses('yüz (surat)')).toEqual(new Set(['yüz']));
  });

  it('regression: a "wrong" pairing is never actually a correct meaning', () => {
    for (const lang of ['en', 'tr'] as const) {
      for (let i = 0; i < 5000; i++) {
        const card = makeRapidFireCard(lang, vocabulary, rand);
        if (card.isCandidateCorrect) continue;
        const own = glossSenses(lang === 'tr' ? card.word.wordTr || card.word.wordEn : card.word.wordEn);
        for (const sense of glossSenses(card.candidateMeaning)) expect(own.has(sense)).toBe(false);
        // …and not the meaning of another entry for the same Kurmanji word.
        for (const twin of vocabulary.filter((w) => w.wordKu === card.word.wordKu)) {
          const twinSenses = glossSenses(lang === 'tr' ? twin.wordTr || twin.wordEn : twin.wordEn);
          for (const sense of glossSenses(card.candidateMeaning)) expect(twinSenses.has(sense)).toBe(false);
        }
      }
    }
  });
});

describe('pronunciation voice', () => {
  it('prefers a Kurmanji voice, then Turkish, then a Turkish language tag', () => {
    const tr = { identifier: 'tr-1', language: 'tr-TR' };
    const en = { identifier: 'en-1', language: 'en-US' };
    expect(pickKurmanjiVoice([en, tr, { identifier: 'ku-1', language: 'ku' }])).toEqual({ language: 'ku', voice: 'ku-1' });
    expect(pickKurmanjiVoice([en, { identifier: 'ckb-1', language: 'ckb-IQ' }, tr])).toEqual({ language: 'tr-TR', voice: 'tr-1' });
    expect(pickKurmanjiVoice([en])).toEqual({ language: 'tr-TR' });
    expect(pickKurmanjiVoice([{ identifier: 'a', language: 'tr-TR' }, { identifier: 'b', language: 'tr-TR', quality: 'Enhanced' }]).voice).toBe('b');
  });
});

describe('interface text', () => {
  it('uppercases Turkish with dotted İ and English normally', () => {
    expect(upper('Sistem', 'tr')).toBe('SİSTEM');
    expect(upper('Dil', 'tr')).toBe('DİL');
    expect(upper('Kıvılcım', 'tr')).toBe('KIVILCIM');
    expect(upper('İleri', 'tr')).toBe('İLERİ');
    expect(upper('Light', 'en')).toBe('LIGHT');
  });

  it('labels parts of speech in both languages, with noun gender', () => {
    expect(partOfSpeechLabel('noun', 'tr', 'f')).toBe('dişil isim');
    expect(partOfSpeechLabel('noun', 'en', 'm')).toBe('masculine noun');
    expect(partOfSpeechLabel('num', 'tr')).toBe('sayı');
    expect(partOfSpeechLabel('f', 'en')).toBe('feminine noun');
    const used = new Set(vocabulary.map((v) => v.partOfSpeech));
    const rawCodes = ['adj', 'adv', 'num', 'pron', 'conj', 'prep', 'demon', 'interj', 'adj/adv', 'noun/verb', 'm', 'f', 'm/f'];
    for (const pos of used) {
      expect(partOfSpeechLabel(pos, 'tr')).not.toBe(pos); // never an untranslated code in Turkish
      expect(rawCodes).not.toContain(partOfSpeechLabel(pos, 'en')); // never an abbreviation in English
    }
  });

  it('streak tiers are localized', () => {
    expect(streakTierName('Spark', STRINGS.tr)).toBe(STRINGS.tr.profile.tiers.spark);
    expect(streakTierName('Newroz Fire', STRINGS.en)).toBe(STRINGS.en.profile.tiers.newrozFire);
  });

  it('Turkish and English catalogues have the same keys and no empty strings', () => {
    const shape = (o: any, path = ''): string[] =>
      Object.entries(o).flatMap(([k, v]) =>
        v && typeof v === 'object' && !Array.isArray(v) ? shape(v, `${path}${k}.`) : [`${path}${k}`],
      );
    expect(shape(STRINGS.tr).sort()).toEqual(shape(STRINGS.en).sort());
    const empties = (o: any): string[] =>
      Object.entries(o).flatMap(([k, v]) => (typeof v === 'string' ? (v.trim() ? [] : [k]) : v && typeof v === 'object' ? empties(v) : []));
    expect(empties(STRINGS.tr)).toEqual([]);
    expect(empties(STRINGS.en)).toEqual([]);
  });

  it('strings stored for uppercase display are already uppercase (Turkish-correct)', () => {
    for (const lang of ['en', 'tr'] as const) {
      const t = STRINGS[lang];
      for (const s of [t.lesson.mistakesTitle, t.lesson.spellingLabel, t.lesson.writeKicker, t.lesson.complete, t.celebrate.levelUp, t.celebrate.newBadge, t.celebrate.newStreakTier, t.story.failGloss, t.common.coachKicker, t.lesson.comboBroke(3)]) {
        expect(s).toBe(upper(s, lang));
      }
    }
  });
});
