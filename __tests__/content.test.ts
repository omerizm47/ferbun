import { validateContent } from '../src/data/validate';
import { courses } from '../src/data/courses';
import { getExercisesForLesson } from '../src/data/exercises';
import { stories } from '../src/data/stories';
import { vocabulary } from '../src/data/vocabulary';
import { checkTypedAnswer } from '../src/utils/answers';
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
          expect({ id: ex.id, lang, a, ok: checkTypedAnswer(a, answers, { strict: ex.type === 'fill_blank' }) })
            .toEqual({ id: ex.id, lang, a, ok: true });
        }
      }
    }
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
});
