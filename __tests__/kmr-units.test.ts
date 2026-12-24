import { courses } from '../src/data/courses';
import { getExercisesForLesson, getLessonTeachCards } from '../src/data/exercises';
import { KMR_EXERCISES } from '../src/data/kmr/exercises';
import { insertKmrUnits, KMR_UNIT_INSERTIONS } from '../src/data/kmr/units';
import { KMR_VOCABULARY } from '../src/data/kmr/vocabulary';
import { Exercise } from '../src/data/types';
import {
  checkAcceptedAnswers, checkDuplicateIds, checkExerciseShapes, checkExplanations, checkOptionShapes, checkTaughtBeforeAsked,
} from '../src/data/validate';
import { vocabulary } from '../src/data/vocabulary';
import { isAcceptedOrder } from '../src/components/exercises/wordOrder';
import { resolveChoices, resolveTypedAnswer } from '../src/i18n/content';
import { checkTypedAnswer, evaluateFillBlank, normalizeAnswer } from '../src/utils/answers';
import { isLessonUnlocked } from '../src/utils/unlock';

const LANGS = ['en', 'tr'] as const;
const HAWAR = /^[a-zA-ZçÇêÊîÎşŞûÛ0-9\s.,!?'’"“”«»:;()\-–—…/_]*$/;

// The course with and without the new units, whether or not they are wired in.
const added = new Set(KMR_UNIT_INSERTIONS.map((i) => i.unit.id));
const before = courses.map((c) => ({ ...c, units: c.units.filter((u) => !added.has(u.id)) }));
const after = insertKmrUnits(before);
const newWords = new Set(KMR_VOCABULARY.map((w) => w.id));
const oldWords = vocabulary.filter((w) => !newWords.has(w.id));
const words = [...oldWords, ...KMR_VOCABULARY];

const lessonsOf = (tree: typeof courses) => tree.flatMap((c) => c.units.flatMap((u) => u.lessons));
const newLessons = KMR_UNIT_INSERTIONS.flatMap((i) => i.unit.lessons);
const exercisesOf = (lessonId: string) => KMR_EXERCISES[lessonId] ?? getExercisesForLesson(lessonId);
const newExercises = newLessons.flatMap((l) => exercisesOf(l.id));
const allExercises = lessonsOf(after).flatMap((l) => exercisesOf(l.id));

/** A lesson's teach cards by the app's own rules: its exercises stand in for those of an existing lesson while the cards are read. */
const cardsOf = (lessonId: string, lang: 'en' | 'tr' = 'en') => {
  const host = getExercisesForLesson('l1_1');
  const kept = [...host];
  const list = [...exercisesOf(lessonId)];
  try {
    host.splice(0, host.length, ...list);
    return getLessonTeachCards('l1_1', lang);
  } finally {
    host.splice(0, host.length, ...kept);
  }
};

const exerciseOf = (id: string) => newExercises.find((e) => e.id === id)!;
/** The answer passes the check its question type is graded with. */
const accepts = (ex: Exercise, typed: string, lang: 'en' | 'tr') => {
  const answers = resolveTypedAnswer(ex, lang);
  return ex.type === 'fill_blank' ? evaluateFillBlank(ex, typed, answers, words).correct : checkTypedAnswer(typed, answers, { vocabulary: words });
};

describe('the added Kurmanji units', () => {
  it('go where they say, numbered in study order, and leave the course they are added to as it was', () => {
    const copy = JSON.stringify(before);
    expect(insertKmrUnits(before).map((c) => c.units.map((u) => u.id))).toEqual([
      ['u1', 'u11', 'u2', 'u12', 'u3', 'u13'], ['u4', 'u5', 'u6', 'u14', 'u15'], ['u7', 'u8', 'u9', 'u10', 'u16'],
    ]);
    expect(after.flatMap((c) => c.units.map((u) => u.order))).toEqual(Array.from({ length: 16 }, (_, i) => i + 1));
    expect(JSON.stringify(before)).toBe(copy);
  });

  it('have 3 to 5 lessons of 5 to 7 exercises, in more than two types each, and no exercises without a lesson', () => {
    for (const { unit } of KMR_UNIT_INSERTIONS) {
      expect(unit.lessons.length).toBeGreaterThanOrEqual(3);
      expect(unit.lessons.length).toBeLessThanOrEqual(5);
      unit.lessons.forEach((l, i) => {
        const list = exercisesOf(l.id);
        expect({ id: l.id, unitId: l.unitId, order: l.order }).toEqual({ id: l.id, unitId: unit.id, order: i + 1 });
        expect({ id: l.id, enough: list.length >= 5 && list.length <= 7 }).toEqual({ id: l.id, enough: true });
        expect({ id: l.id, mixed: new Set(list.map((e) => e.type)).size > 2 }).toEqual({ id: l.id, mixed: true });
      });
    }
    expect(Object.keys(KMR_EXERCISES).sort()).toEqual(newLessons.map((l) => l.id).sort());
  });

  it('close nothing for a learner who is already past them', () => {
    const lessons = lessonsOf(before).map((l) => l.id);
    for (let done = 0; done <= lessons.length; done++) {
      const passed = new Set(lessons.slice(0, done));
      const isDone = (id: string) => passed.has(id);
      for (const id of lessons.slice(0, done + 1)) {
        expect({ done, id, open: isLessonUnlocked(id, isDone, after) }).toEqual({ done, id, open: isLessonUnlocked(id, isDone, before) });
      }
    }
  });

  it('reuse no id of a unit, lesson, exercise or word', () => {
    expect(checkDuplicateIds(after.flatMap((c) => c.units.map((u) => u.id)), 'units')).toEqual([]);
    expect(checkDuplicateIds(lessonsOf(after).map((l) => l.id), 'lessons')).toEqual([]);
    expect(checkDuplicateIds(allExercises.map((e) => e.id), 'exercises')).toEqual([]);
    expect(checkDuplicateIds(words.map((w) => w.id), 'words')).toEqual([]);
  });

  it('have a Turkish title, description and prompt wherever there is an English one', () => {
    for (const { unit } of KMR_UNIT_INSERTIONS) expect([unit.titleTr, unit.descriptionTr].every(Boolean)).toBe(true);
    expect(newLessons.filter((l) => !l.titleTr).map((l) => l.id)).toEqual([]);
    expect(newExercises.filter((e) => !e.questionEn !== !e.questionTr || !e.explanation !== !e.explanationTr).map((e) => e.id)).toEqual([]);
  });
});

describe('their exercises', () => {
  it('pass the shape, option, answer and explanation rules, and so do the older ones with the new words in the glossary', () => {
    expect(checkExerciseShapes(newExercises)).toEqual([]);
    expect(checkOptionShapes(newExercises)).toEqual([]);
    expect(checkAcceptedAnswers(allExercises, words)).toEqual([]);
    for (const l of newLessons) expect(checkExplanations(exercisesOf(l.id), l.type)).toEqual([]);
  });

  it('ask for nothing before it was shown, over the whole course in its new order', () => {
    const taught = lessonsOf(after).map((l) => ({
      id: l.id, review: l.titleKu === 'Dubare', cards: cardsOf(l.id).map((c) => c.ku), exercises: exercisesOf(l.id),
    }));
    expect(checkTaughtBeforeAsked(taught, words)).toEqual([]);
  });

  it('put every word to be written on the lesson’s own cards, once and in both languages', () => {
    for (const l of newLessons) {
      const [en, tr] = LANGS.map((lang) => cardsOf(l.id, lang).map((c) => c.ku));
      expect({ id: l.id, cards: tr }).toEqual({ id: l.id, cards: en });
      expect(en.length).toBeGreaterThanOrEqual(2);
      const writing = exercisesOf(l.id).filter((e) => e.type === 'writing');
      for (const ex of writing) expect(en.map((c) => c.toLowerCase())).toContain([ex.correctAnswer].flat()[0].toLowerCase());
    }
  });

  it('accept each of their own typed answers', () => {
    for (const ex of newExercises.filter((e) => ['translation', 'writing', 'fill_blank'].includes(e.type))) {
      for (const lang of LANGS) {
        const answers = resolveTypedAnswer(ex, lang);
        for (const a of [answers].flat()) {
          const ok = ex.type === 'fill_blank' ? evaluateFillBlank(ex, a, answers, words).exact : checkTypedAnswer(a, answers);
          expect({ id: ex.id, lang, a, ok }).toEqual({ id: ex.id, lang, a, ok: true });
        }
      }
    }
  });

  it('accept the forms that dictionaries and grammars give beside the taught one', () => {
    const forms: Record<string, string[]> = {
      mt20: ['Ji kû derê yî?', 'Ji ku derê yî?'],
      mt33: ['şev xweş', 'şeva te bi xêr'],
      mt34: ['ji kerema xwe ra'],
      aq28: ['Tu mamosta yî?', 'Gelo tu mamosta yî?'],
      wd7: ['pênşemb', 'pênşembî'],
      wd24: ['bê', 'sêşembê'],
      wd26: ['yekşembê', 'roja yekşembê'],
      nb6: ['yanzde'],
      nb12: ['şanzde'],
    };
    for (const [id, list] of Object.entries(forms)) {
      for (const lang of LANGS) {
        for (const a of list) expect({ id, lang, a, ok: accepts(exerciseOf(id), a, lang) }).toEqual({ id, lang, a, ok: true });
      }
    }
  });

  it('do not take "we" (your) for "wê" (her)', () => {
    for (const lang of LANGS) {
      for (const right of ['wê', 'Navê wê çi ye?']) expect({ lang, right, ok: accepts(exerciseOf('mt27'), right, lang) }).toEqual({ lang, right, ok: true });
      for (const wrong of ['we', 'navê we', 'Navê we çi ye?']) expect({ lang, wrong, ok: accepts(exerciseOf('mt27'), wrong, lang) }).toEqual({ lang, wrong, ok: false });
    }
  });

  it('take no missing accent for a slip when it makes one word of a sentence another taught word', () => {
    const headwords = new Set(words.map((w) => normalizeAnswer(w.wordKu)));
    const plain = (w: string) => w.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const taken: string[] = [];
    for (const ex of newExercises.filter((e) => ['translation', 'writing'].includes(e.type))) {
      for (const lang of LANGS) {
        const answers = [resolveTypedAnswer(ex, lang)].flat().map(normalizeAnswer);
        for (const parts of answers.map((a) => a.split(' '))) {
          parts.forEach((word, i) => {
            const typed = parts.map((w, j) => (j === i ? plain(w) : w)).join(' ');
            if (plain(word) === word || !headwords.has(plain(word)) || answers.includes(typed)) return;
            if (accepts(ex, typed, lang)) taken.push(`${ex.id} (${lang}): ${typed}`);
          });
        }
      }
    }
    expect(taken).toEqual([]);
  });

  it('show a word before it is a tile to place', () => {
    const wordsIn = (text: string) => normalizeAnswer(text).split(/[^\p{L}]+/u).filter(Boolean);
    const shown = new Set<string>();
    const unseen: string[] = [];
    for (const l of lessonsOf(after)) {
      const list = exercisesOf(l.id);
      const read = [...cardsOf(l.id).map((c) => c.ku), ...list.map((e) => e.questionKu?.split(' = ')[0] ?? '')];
      read.flatMap(wordsIn).forEach((w) => shown.add(w));
      const tiles = list.flatMap((e) => e.words ?? []).flatMap(wordsIn);
      if (newLessons.includes(l)) unseen.push(...tiles.filter((w) => !shown.has(w)));
      tiles.forEach((w) => shown.add(w));
    }
    // Forms of heval, qelem, pêncşem, bazar, dîtin, çûn, xwendin and vexwarin, which the course has taught by then.
    expect(unseen).toEqual(['hevalê', 'qelema', 'pêncşemê', 'bazarê', 'nebînin', 'çû', 'xwend', 'vexwin']);
  });

  it('say on a card what a Kurdish prompt means when the answer to it is Kurdish too', () => {
    const replies = newExercises.filter((e) => e.type === 'multiple_choice' && e.questionKu && !e.optionsTr && /\p{L}/u.test([e.correctAnswer].flat()[0]));
    expect(replies.map((e) => e.id)).toEqual(['aq3', 'aq25', 'aq29', 'wd17']);
    for (const ex of replies) {
      const card = ex.teach?.find((c) => c.ku === ex.questionKu);
      expect({ id: ex.id, en: !!card?.en, tr: !!card?.tr }).toEqual({ id: ex.id, en: true, tr: true });
    }
  });

  it('build each sentence from its tiles, with no spare tile that belongs in it', () => {
    for (const ex of newExercises.filter((e) => e.type === 'word_order')) {
      const spare = (ex.distractors ?? []).filter((d) => ex.words?.includes(d));
      expect({ id: ex.id, ok: isAcceptedOrder(ex, ex.words ?? []), spare }).toEqual({ id: ex.id, ok: true, spare: [] });
    }
  });

  it('offer the right option once among different ones, in both languages', () => {
    for (const ex of newExercises.filter((e) => e.type === 'multiple_choice')) {
      for (const lang of LANGS) {
        const { options = [], correct } = resolveChoices(ex, lang);
        expect({ id: ex.id, lang, right: options.filter((o) => o === correct).length, all: new Set(options).size })
          .toEqual({ id: ex.id, lang, right: 1, all: options.length });
      }
    }
  });

  it('write Kurdish in the Hawar alphabet, in composed letters', () => {
    const kurdishOf = (ex: Exercise) => [
      ex.questionKu?.split(' = ')[0], ...(ex.words ?? []), ...(ex.distractors ?? []), ...(ex.pairs ?? []).map((p) => p.ku), ...(ex.teach ?? []).map((p) => p.ku),
      ...(ex.type === 'multiple_choice' || ex.type === 'true_false' ? [] : [ex.correctAnswer].flat()),
    ];
    const kurdish = [...newExercises.flatMap(kurdishOf), ...newLessons.map((l) => l.titleKu), ...KMR_VOCABULARY.flatMap((w) => [w.wordKu, w.exampleKu])];
    expect(kurdish.filter((k) => k !== undefined && !HAWAR.test(k))).toEqual([]);
    const text = JSON.stringify([KMR_EXERCISES, KMR_UNIT_INSERTIONS, KMR_VOCABULARY]);
    expect(text).toBe(text.normalize('NFC'));
  });
});

describe('their words', () => {
  it('have both meanings, a full example, a unit that is added here, and a gender when they are nouns', () => {
    for (const w of KMR_VOCABULARY) {
      const full = [w.wordEn, w.wordTr, w.exampleKu, w.exampleEn, w.exampleTr].every((t) => t?.trim());
      expect({ id: w.id, full, unit: added.has(w.unitId ?? ''), gender: !!w.gender }).toEqual({ id: w.id, full: true, unit: true, gender: w.partOfSpeech === 'noun' });
    }
  });

  it('repeat no headword but ku, "where?" beside the conjunction, and give an example sentence one meaning', () => {
    const headwords = words.map((w) => w.wordKu.toLowerCase());
    expect(KMR_VOCABULARY.filter((w) => headwords.filter((h) => h === w.wordKu.toLowerCase()).length > 1).map((w) => w.wordKu)).toEqual(['ku']);
    const meanings = new Map<string, string>();
    for (const w of words.filter((v) => v.exampleKu)) {
      const both = `${w.exampleEn} / ${w.exampleTr}`;
      expect(meanings.get(w.exampleKu!) ?? both).toBe(both);
      meanings.set(w.exampleKu!, both);
    }
  });

  it('are each taught in the unit they name', () => {
    const shown = (unitId: string) => KMR_UNIT_INSERTIONS.find((i) => i.unit.id === unitId)!.unit.lessons
      .flatMap((l) => [...cardsOf(l.id).map((c) => c.ku), ...exercisesOf(l.id).map((e) => e.questionKu ?? '')]).join(' ').toLowerCase();
    const missing = KMR_VOCABULARY.filter((w) => !new RegExp(`(^|[^\\p{L}])${w.wordKu}($|[^\\p{L}])`, 'u').test(shown(w.unitId!)));
    expect(missing.map((w) => w.wordKu)).toEqual([]);
  });
});
