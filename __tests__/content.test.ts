import {
  checkAcceptedAnswers, checkExerciseShapes, checkExplanations, checkOptionShapes, checkTaughtBeforeAsked, validateContent,
} from '../src/data/validate';
import { courses } from '../src/data/courses';
import { getExercisesForLesson, getLessonTeachCards } from '../src/data/exercises';
import { searchFold, searchVocabulary } from '../src/data/orthography';
import { stories } from '../src/data/stories';
import { CKB_VOCABULARY } from '../src/data/ckb/vocabulary';
import { Exercise } from '../src/data/types';
import { vocabulary } from '../src/data/vocabulary';
import { checkTypedAnswer, evaluateFillBlank } from '../src/utils/answers';
import { resolveChoices, resolveTypedAnswer } from '../src/i18n/content';

const exercises = courses.flatMap((c) => c.units.flatMap((u) => u.lessons.flatMap((l) => getExercisesForLesson(l.id))));

describe('course content', () => {
  it('passes the built-in content validator with zero problems', () => {
    expect(validateContent()).toEqual([]);
  });

  it('every typed exercise accepts its own canonical answer (both languages)', () => {
    for (const ex of exercises.filter((e) => ['translation', 'writing', 'fill_blank'].includes(e.type))) {
      for (const lang of ['en', 'tr'] as const) {
        const answers = resolveTypedAnswer(ex, lang);
        for (const a of Array.isArray(answers) ? answers : [answers]) {
          const ok = ex.type === 'fill_blank'
            ? evaluateFillBlank(ex, a, answers, vocabulary).exact
            : checkTypedAnswer(a, answers);
          expect({ id: ex.id, lang, a, ok }).toEqual({ id: ex.id, lang, a, ok: true });
        }
      }
    }
  });

  it('judges a typed Kurdish word alike in both languages, unless the two prompts ask for different things', () => {
    const list = (a: string | string[]) => (Array.isArray(a) ? a : [a]);
    const differs: Record<string, string[]> = {};
    for (const ex of exercises.filter((e) => e.correctAnswerTr !== undefined && ['translation', 'writing', 'fill_blank'].includes(e.type))) {
      if (ex.id === 'gv6') continue; // its answer is a word of the bridge language
      const [en, tr] = [list(ex.correctAnswer), list(ex.correctAnswerTr!)];
      differs[ex.id] = [...en.filter((a) => !tr.includes(a)), ...tr.filter((a) => !en.includes(a))];
    }
    expect(differs).toEqual({
      e12: ['sax'], // "iyi" is also "well"
      e37: ['mirov'], // "people" are also persons, "halk" is not
      e40: ['we'], // "your" also speaks to several people, "senin" only to one
      r5: ['wê'], // "onun" is his and her
      mt27: ['wî'],
      h2: ['oda'], // the Turkish prompt prints this word itself
      cm18: ['deve'],
    });
  });

  it('does not accept an answer that leaves out what the question asks for', () => {
    const accepts = (id: string, input: string) => {
      const ex = exercises.find((e) => e.id === id)!;
      return (['en', 'tr'] as const).map((lang) => checkTypedAnswer(input, resolveTypedAnswer(ex, lang)));
    };
    expect(accepts('e18', 'baş')).toEqual([false, false]); // "It is good" needs its "e"
    expect(accepts('e18', 'Ew baş e.')).toEqual([true, true]);
    expect(accepts('fe6', 'hêrs')).toEqual([false, false]); // the noun "anger", not "angry"
    expect(accepts('fe6', 'bi hêrs')).toEqual([true, true]);
  });

  it('multiple-choice answers are among their options in both languages, with no duplicate options', () => {
    for (const ex of exercises.filter((e) => e.type === 'multiple_choice')) {
      for (const lang of ['en', 'tr'] as const) {
        const { options, correct } = resolveChoices(ex, lang);
        expect(options).toBeDefined();
        expect(options).toContain(correct as string);
        expect(new Set(options).size).toBe(options!.length);
      }
    }
  });

  it('story questions have unique options containing the answer', () => {
    for (const s of stories) {
      for (const q of s.comprehensionQuestions) {
        expect(q.options).toContain(q.correctAnswer);
        expect(new Set(q.options).size).toBe(q.options.length);
        if (q.optionsTr) {
          expect(q.optionsTr).toContain(q.correctAnswerTr);
          expect(new Set(q.optionsTr).size).toBe(q.optionsTr.length);
        }
      }
    }
  });

  it('uses only Kurmanji (Hawar) letters in Kurdish fields', () => {
    const allowed = /^[a-zA-ZçÇêÊîÎşŞûÛ0-9\s.,!?'’"“”«»:;()\-–—…/_]*$/;
    const kurdish = [
      ...vocabulary.map((v) => v.wordKu),
      ...vocabulary.map((v) => v.exampleKu ?? ''),
      ...stories.flatMap((s) => s.paragraphs.flatMap((p) => p.map((w) => w.ku))),
    ];
    const bad = kurdish.filter((k) => !allowed.test(k));
    expect(bad).toEqual([]);
  });

  it('every vocabulary entry has an English and a Turkish meaning', () => {
    expect(vocabulary.filter((v) => !v.wordEn?.trim() || !v.wordTr?.trim()).map((v) => v.id)).toEqual([]);
  });

  it('every example sentence has both meanings, the same ones wherever it is used', () => {
    const meanings = new Map<string, string>();
    for (const v of vocabulary) {
      if (!v.exampleKu) continue;
      expect({ id: v.id, en: !!v.exampleEn, tr: !!v.exampleTr }).toEqual({ id: v.id, en: true, tr: true });
      const both = `${v.exampleEn} / ${v.exampleTr}`;
      expect(meanings.get(v.exampleKu) ?? both).toBe(both);
      meanings.set(v.exampleKu, both);
    }
  });

  it('Numbers 1-10 teaches all ten', () => {
    const cards = getLessonTeachCards('l6_1').map((c) => c.ku);
    expect(cards).toEqual(expect.arrayContaining(['yek', 'du', 'sê', 'çar', 'pênc', 'şeş', 'heft', 'heşt', 'neh', 'deh']));
  });

  it('teach cards never show one word twice or pass off the English half as a meaning in Turkish', () => {
    for (const lesson of courses.flatMap((c) => c.units.flatMap((u) => u.lessons))) {
      const en = getLessonTeachCards(lesson.id, 'en');
      const tr = getLessonTeachCards(lesson.id, 'tr');
      expect(new Set(en.map((c) => c.ku.toLowerCase())).size).toBe(en.length);
      expect({ lesson: lesson.id, cards: tr.map((c) => c.ku) }).toEqual({ lesson: lesson.id, cards: en.map((c) => c.ku) });
    }
  });

  it('teaches the pronoun pairs one word at a time, not "ez / min = I"', () => {
    const cards = getLessonTeachCards('l2_3');
    expect(cards.some((c) => c.ku.includes('/'))).toBe(false);
    expect(cards).toEqual(expect.arrayContaining([{ ku: 'min', en: 'my, me' }]));
  });
});

describe('content rules', () => {
  const ex = (over: Partial<Exercise>): Exercise => ({ id: 'x', lessonId: 'x', type: 'multiple_choice', correctAnswer: '', order: 1, ...over });
  const rules = (issues: { rule?: string }[]) => issues.map((i) => i.rule);

  it('ASK-01: the right option may not be the only one with a comma', () => {
    const options = ['nice, pleasant', 'ugly', 'big'];
    expect(rules(checkOptionShapes([ex({ options, correctAnswer: 'nice, pleasant', optionsTr: ['hoş', 'çirkin', 'büyük'], correctAnswerTr: 'hoş' })]))).toEqual(['ASK-01']);
    expect(checkOptionShapes([ex({ options: ['nice, pleasant', 'ugly, bad', 'big'], correctAnswer: 'nice, pleasant' })])).toEqual([]);
    expect(checkOptionShapes([ex({ options, correctAnswer: 'big' })])).toEqual([]);
  });

  it('ASK-02: another taught word for the same meaning is accepted', () => {
    const writing = { type: 'writing' as const, questionEn: 'Write "dog" in Kurdish.' };
    expect(rules(checkAcceptedAnswers([ex({ ...writing, correctAnswer: 'se' })], vocabulary))).toContain('ASK-02');
    const both = checkAcceptedAnswers([ex({ ...writing, correctAnswer: ['se', 'kûçik'] })], vocabulary);
    expect(both).toEqual([]);
    const choice = { questionEn: 'How do you say "dog" in Kurdish?', correctAnswer: 'se' };
    expect(rules(checkAcceptedAnswers([ex({ ...choice, options: ['se', 'kûçik', 'gur'] })], vocabulary))).toContain('ASK-02');
  });

  it('ASK-02: a Turkish "onun" blank takes wî and wê', () => {
    const blank = { type: 'fill_blank' as const, questionKu: 'Kitêba ____ nû ye.', questionEn: 'Complete: "His book is new."', questionTr: 'Tamamla: "Onun kitabı yeni."' };
    expect(rules(checkAcceptedAnswers([ex({ ...blank, correctAnswer: 'wî' })], vocabulary))).toEqual(['ASK-02']);
    expect(checkAcceptedAnswers([ex({ ...blank, correctAnswer: 'wî', correctAnswerTr: ['wî', 'wê'] })], vocabulary)).toEqual([]);
  });

  it('EXPL-01: fill-ins and grammar questions explain themselves in both languages', () => {
    const blank = ex({ type: 'fill_blank', correctAnswer: 'im', explanation: 'I am.' });
    expect(rules(checkExplanations([blank], 'vocab'))).toEqual(['EXPL-01']);
    expect(checkExplanations([{ ...blank, explanationTr: 'Ben.' }], 'vocab')).toEqual([]);
    expect(checkExplanations([ex({})], 'vocab')).toEqual([]);
    expect(rules(checkExplanations([ex({})], 'grammar'))).toEqual(['EXPL-01']);
  });

  it('TEACH: nothing is typed before it was shown, and reviews add no headword', () => {
    const write = (answer: string) => ex({ type: 'writing', questionEn: 'Write it.', correctAnswer: answer });
    const lesson = (id: string, review: boolean, cards: string[], exercises: Exercise[]) => ({ id, review, cards, exercises });
    expect(checkTaughtBeforeAsked([lesson('a', false, ['nan'], []), lesson('b', false, [], [write('nan')])], vocabulary)).toEqual([]);
    expect(rules(checkTaughtBeforeAsked([lesson('a', false, [], [write('nan')])], vocabulary))).toEqual(['TEACH-01']);
    expect(rules(checkTaughtBeforeAsked([lesson('a', true, ['nan'], [write('nan')])], vocabulary))).toEqual(['TEACH-02']);
    const ending = ex({ type: 'fill_blank', questionKu: 'Ser__ min', correctAnswer: 'ê' });
    expect(checkTaughtBeforeAsked([lesson('a', false, [], [ending])], vocabulary)).toEqual([]);
  });

  it('word_order sentences are made of exactly their tiles', () => {
    const order = { type: 'word_order' as const, questionEn: 'I drink water.', words: ['ez', 'avê', 'vedixwim'] };
    expect(checkExerciseShapes([ex({ ...order, correctAnswer: 'Ez avê vedixwim.', distractors: ['nan'] })])).toEqual([]);
    expect(checkExerciseShapes([ex({ ...order, correctAnswer: ['Ez avê vedixwim.', 'Ez nan dixwim.'] })])).toHaveLength(1);
    expect(checkExerciseShapes([ex({ type: 'word_order', correctAnswer: 'Ez.', words: ['ez'] })])).toHaveLength(1);
  });
});

describe('vocabulary search', () => {
  const found = (query: string, lang: 'en' | 'tr') => searchVocabulary(vocabulary, query, lang).map((w) => w.wordKu);

  it('reads Turkish capitals, dotted and dotless', () => {
    expect(found('İyi', 'tr')[0]).toBe('baş');
    expect(found('İnsan', 'tr')[0]).toBe('mirov');
    expect(found('İlaç', 'tr')[0]).toBe('derman');
    expect(found('KAPI', 'tr')[0]).toBe('derî');
    expect(found('KIRMIZI', 'tr')[0]).toBe('sor');
    expect(searchFold('IŞIK')).toBe(searchFold('ışık'));
  });

  it('finds words typed without their Turkish or Kurdish letters', () => {
    expect(found('goz', 'tr')[0]).toBe('çav');
    expect(found('agiz', 'tr')[0]).toBe('dev');
    expect(found('ogretmen', 'tr')[0]).toBe('mamoste');
    expect(found('rojbas', 'en')[0]).toBe('rojbaş');
  });

  it('finds compounds whatever the spacing', () => {
    for (const query of ['fêrbûn', 'ferbun', 'fêr bûn', 'fêr-bûn']) expect(found(query, 'en')[0]).toBe('fêr bûn');
    expect(found('roj baş', 'en')[0]).toBe('rojbaş');
    for (const query of ['xoş wîstin', 'xoşwîstin']) {
      expect(searchVocabulary(CKB_VOCABULARY, query, 'en').map((w) => w.wordKu)[0]).toBe('xoş-wîstin');
    }
  });

  it('puts exact matches first, then prefixes, then the rest', () => {
    expect(found('at', 'tr')[0]).toBe('hesp');
    expect(found('ev', 'tr').slice(0, 3).sort()).toEqual(['ev', 'mal', 'xanî']);
    expect(found('go', 'en')[0]).toBe('çûn');
    expect(found('sê', 'en').slice(0, 2)).toEqual(['sê', 'se']);
    expect(found('se', 'en').slice(0, 2)).toEqual(['se', 'sê']);
  });

  it('matches the Kurdish and the active bridge language only', () => {
    expect(found('good', 'tr')).toEqual([]);
    expect(found('iyi', 'en')).toEqual([]);
    expect(found('good', 'en')[0]).toBe('baş');
  });

  it('keeps the Sorani digraphs apart and returns everything for an empty query', () => {
    expect(searchFold('gull')).toBe('gull');
    expect(searchVocabulary(vocabulary, '  ', 'en')).toHaveLength(vocabulary.length);
  });
});
