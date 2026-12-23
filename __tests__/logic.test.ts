import { lessonScore, comboBonusXp, lessonXp, maxLessonXp, storyPassed, storyPassMark } from '../src/utils/lessonScoring';
import { isPassed, isUnitUnlocked, isUnitUnlockedById, isLessonUnlocked } from '../src/utils/unlock';
import { courses } from '../src/data/courses';
import { getExercisesForLesson, getLessonTeachCards, getOrderedExercisesForLesson } from '../src/data/exercises';
import { CardState, dealWords, makeRapidFireCard, glossSenses } from '../src/utils/rapidFire';
import {
  ROUND_LIMIT_SECONDS, Round, START_SECONDS, UNTIMED_CARDS, answer, pause, proceed, startRound, stop, tick,
} from '../src/components/marathon/round';
import { getTrack } from '../src/data/tracks';
import { MIN_WORDS, marathonWords } from '../src/components/marathon/marathonWords';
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

  it('combo bonus is reachable in real lessons (4 to 7 exercises)', () => {
    const maxLessonLength = Math.max(...courses.flatMap((c) => c.units.flatMap((u) => u.lessons.map((l) => getExercisesForLesson(l.id).length))));
    expect(comboBonusXp(maxLessonLength)).toBeGreaterThan(0);
    expect(comboBonusXp(4)).toBe(0);
    expect(comboBonusXp(5)).toBe(3);
    expect(comboBonusXp(7)).toBe(5);
    expect(lessonXp(100, 0)).toBe(XP_PER_PERFECT_LESSON);
    expect(lessonXp(100, 7)).toBe(XP_PER_PERFECT_LESSON + 5);
    expect(maxLessonXp(4)).toBe(XP_PER_PERFECT_LESSON);
    expect(maxLessonXp(7)).toBe(XP_PER_PERFECT_LESSON + 5);
  });

  it('regression: more mistakes never pay more, wherever they fall', () => {
    for (let total = 4; total <= 7; total++) {
      let previous = Infinity;
      for (let missed = 0; missed <= total; missed++) {
        // The best run of right answers can be anything up to the whole lesson once retries count.
        const pays = Array.from({ length: total + 1 }, (_, combo) => lessonXp(lessonScore(total, missed), combo));
        expect(Math.max(...pays)).toBeLessThanOrEqual(previous);
        previous = Math.min(...pays);
      }
      expect(previous).toBe(XP_PER_LESSON / 2);
    }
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

  it('a skipped lesson counts as passed, an unknown one does not', () => {
    expect(isPassed({ completed: true })).toBe(true);
    expect(isPassed({ completed: false, skipped: true })).toBe(true);
    expect(isPassed({ completed: false })).toBe(false);
    expect(isPassed(undefined)).toBe(false);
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
    const production = new Set(['translation', 'writing', 'fill_blank', 'word_order']);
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
        const word = vocabulary[Math.floor(rand() * vocabulary.length)];
        const card = makeRapidFireCard(word, lang, vocabulary, vocabulary, rand);
        expect(card.word).toBe(word);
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

  /** Every wrong meaning a word can be dealt, by steering the dice: "wrong", which pool, which of the pool. */
  const wrongMeanings = (word: (typeof vocabulary)[number], sameTheme: boolean, words = vocabulary) => {
    const meanings = new Set<string>();
    for (let step = 0; step < vocabulary.length; step++) {
      const dice = [0.9, sameTheme ? 0 : 0.9, step / vocabulary.length];
      const card = makeRapidFireCard(word, 'en', words, vocabulary, () => dice.shift()!);
      if (!card.isCandidateCorrect) meanings.add(card.candidateMeaning);
    }
    return meanings;
  };
  const byKu = (ku: string) => vocabulary.find((w) => w.wordKu === ku)!;

  it('regression: words with the same meaning in the other language are not dealt as wrong', () => {
    // "cup" and "glass", "nice" and "beautiful", "trouble" and "pain" are one word each in Turkish.
    for (const [a, b] of [['qedeh', 'cam'], ['xweş', 'rind'], ['derd', 'kul']]) {
      expect(byKu(a).wordEn).not.toBe(byKu(b).wordEn);
      expect(wrongMeanings(byKu(a), false).has(byKu(b).wordEn)).toBe(false);
      expect(wrongMeanings(byKu(b), false).has(byKu(a).wordEn)).toBe(false);
    }
  });

  it('a wrong meaning is of the same kind of word, and often of the same theme, where there are enough', () => {
    const glosses = (test: (w: (typeof vocabulary)[number]) => boolean) => new Set(vocabulary.filter(test).map((w) => w.wordEn));
    const verbs = glosses((w) => w.partOfSpeech === 'verb');
    const çûn = wrongMeanings(byKu('çûn'), false);
    expect([...çûn].filter((meaning) => !verbs.has(meaning))).toEqual([]);
    expect(çûn.size).toBeGreaterThan(10);

    const animals = glosses((w) => w.theme === byKu('hesp').theme);
    expect([...wrongMeanings(byKu('hesp'), true)].filter((meaning) => !animals.has(meaning))).toEqual([]);
  });

  it('a rare kind of word is not dealt the same two meanings again and again', () => {
    vocabulary
      .filter((w) => vocabulary.filter((v) => v.partOfSpeech === w.partOfSpeech).length <= 3)
      .forEach((w) => expect(wrongMeanings(w, false).size).toBeGreaterThan(2));
  });

  it('wrong meanings come from the words of the round, and from the rest of the corpus only when these are too few', () => {
    const nouns = vocabulary.filter((w) => w.partOfSpeech === 'noun').slice(0, 12);
    const asked = new Set(nouns.map((w) => w.wordEn));
    nouns.forEach((w) => expect([...wrongMeanings(w, false, nouns)].filter((meaning) => !asked.has(meaning))).toEqual([]));
    // Not one other verb in the round, so the verbs of the corpus stand in.
    expect(wrongMeanings(byKu('çûn'), false, [byKu('çûn'), ...nouns]).size).toBeGreaterThan(10);
  });

  it('knows a homonym the round does not ask', () => {
    const [sun, day] = vocabulary.filter((w) => w.wordKu === 'roj');
    const round = [sun, ...vocabulary.filter((w) => w !== day && w.wordKu !== 'roj').slice(0, 5)];
    expect(wrongMeanings(sun, false, round).has(day.wordEn)).toBe(false);
  });

  it('deals every word before any comes again, and none twice in a row', () => {
    const words = vocabulary.slice(0, 5);
    for (let round = 0; round < 50; round++) {
      const next = dealWords(words);
      const dealt = Array.from({ length: 15 }, next);
      for (let i = 0; i < 15; i += 5) expect(new Set(dealt.slice(i, i + 5)).size).toBe(5);
      dealt.slice(1).forEach((word, i) => expect(word).not.toBe(dealt[i]));
    }
    const only = dealWords([words[0]]);
    expect([only(), only()]).toEqual([words[0], words[0]]);
  });
});

describe('a Word Marathon round', () => {
  const [first, second] = vocabulary;
  const card = (word = first, isCandidateCorrect = true): CardState => ({ word, candidateMeaning: 'x', isCandidateCorrect });
  const deal = () => card(second);
  const say = (round: Round, right: boolean) => answer(round, right === round.card.isCandidateCorrect, deal);

  it('a right answer buys a second, never more than the clock started with', () => {
    let round = startRound(true, card());
    expect(say(round, true)).toMatchObject({ phase: 'asking', left: START_SECONDS, right: 1, combo: 1 });
    round = tick(tick(round));
    expect(say(round, true).left).toBe(START_SECONDS - 1);
  });

  it('a wrong one costs two, breaks the combo, and stops the clock until the right meaning was shown', () => {
    const before = say(say(startRound(true, card()), true), true);
    const round = say(before, false);
    expect(round).toMatchObject({ phase: 'correcting', left: START_SECONDS - 2, asked: 3, right: 2, combo: 0, maxCombo: 2, missed: [second] });
    expect(tick(round)).toBe(round);
    expect(say(round, true)).toBe(round);
    expect(proceed(round, deal).phase).toBe('asking');
    // The same word missed twice is one word to learn.
    expect(say(proceed(round, deal), false).missed).toEqual([second]);
  });

  it('ends when the clock runs out, on a tick or on the penalty', () => {
    const almost: Round = { ...startRound(true, card()), left: 1 };
    expect(tick(almost)).toMatchObject({ phase: 'over', ending: 'time', left: 0 });
    const penalised = say(almost, false);
    expect(penalised).toMatchObject({ phase: 'correcting', left: 0 });
    expect(proceed(penalised, deal)).toMatchObject({ phase: 'over', ending: 'time' });
  });

  it('regression: ends for a player who is never wrong', () => {
    let round = startRound(true, card());
    let seconds = 0;
    while (round.phase !== 'over' && seconds < 1000) {
      for (let i = 0; i < 5; i++) round = say(round, true);
      round = tick(round);
      seconds += 1;
    }
    expect(seconds).toBe(ROUND_LIMIT_SECONDS);
    expect(round.ending).toBe('time');
  });

  it('without a clock it is a fixed number of cards, and nothing pauses it', () => {
    let round = startRound(false, card());
    expect(tick(round)).toBe(round);
    expect(pause(round)).toBe(round);
    for (let i = 0; i < UNTIMED_CARDS; i++) {
      expect(round.phase).toBe('asking');
      round = proceed(say(round, i % 4 !== 0), deal);
    }
    expect(round).toMatchObject({ phase: 'over', ending: 'done', asked: UNTIMED_CARDS });
  });

  it('a pause stands still and goes on with another card; closing ends the round', () => {
    const paused = pause(tick(startRound(true, card())));
    expect(tick(paused)).toBe(paused);
    expect(say(paused, true)).toBe(paused);
    expect(proceed(paused, deal)).toMatchObject({ phase: 'asking', left: START_SECONDS - 1, card: { word: second } });
    expect(stop(paused)).toMatchObject({ phase: 'over', ending: 'left' });
  });
});

describe('the words of a Word Marathon', () => {
  const known = (words: { id: string }[]) =>
    Object.fromEntries(words.map((w) => [w.id, { vocabId: w.id, masteryLevel: 1 }]));

  it.each(['kmr', 'ckb'] as const)('%s: a new learner is asked only what the first unit teaches', (id) => {
    const { content } = getTrack(id);
    const { words, met } = marathonWords(content, {}, () => false);
    expect(met).toBe(0);
    expect(words.length).toBeGreaterThan(5);
    expect(words.length).toBeLessThanOrEqual(MIN_WORDS);
    const taught = content.courses[0].units[0].lessons.flatMap((l) => content.getLessonTeachCards(l.id)).map((card) => card.ku.toLowerCase());
    words.forEach((w) => expect(taught).toContain(w.wordKu.toLowerCase()));
  });

  it('the words met come first, and are the only ones once there are enough', () => {
    const { content } = getTrack('kmr');
    const few = content.vocabulary.slice(-3);
    const some = marathonWords(content, known(few), () => false);
    expect(some.met).toBe(3);
    expect(some.words).toEqual(expect.arrayContaining(few));
    expect(some.words.length).toBeGreaterThan(3);
    const many = content.vocabulary.slice(-MIN_WORDS);
    expect(marathonWords(content, known(many), () => false)).toEqual({ words: many, met: MIN_WORDS });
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
    const used = new Set([...vocabulary, ...getTrack('ckb').content.vocabulary].map((v) => v.partOfSpeech));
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
      for (const s of [t.lesson.mistakesTitle, t.exercises.correctSpelling, t.exercises.writeKicker, t.lesson.complete, t.story.failGloss, t.coach.kicker, t.lesson.comboBroke(3)]) {
        expect(s).toBe(upper(s, lang));
      }
    }
  });
});
