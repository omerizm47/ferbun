// Fêrbûn: the cards a Sorani lesson opens with, and the words finishing it puts
// into the review deck.
//
// The Kurmanji cards are read out of the quoted gloss in an English prompt. The
// Sorani ones do not need to be: every Sorani token in an exercise is a headword
// of ./vocabulary.ts (LEX-01), so the exercise says which words it is about and
// the vocabulary entry says what they mean. A word that does not lead to exactly
// one entry gets no card, because the alternative is to guess which is meant.

import { arabicForm } from './arabic-script';
import { getCkbExercisesForLesson } from './exercises';
import { letterNotes } from './sounds';
import { CKB_VOCABULARY } from './vocabulary';
import type { SoraniExercise } from './exercises';
import type { SoraniVocabWord } from './vocabulary';
import type { TeachCard } from '../exercises';
import type { Lang } from '../../i18n/types';

export interface SoraniTeachCard extends TeachCard {
  vocabId: string;
  /** The word in the Arabic-based script, where a source settles it. */
  arab?: string;
  /** What ll or rr stands for, on the first card of the lesson that has it. */
  note?: string;
  /** The dictionaries do not bear the entry out; see SoraniVocabWord. */
  awaitingReview?: boolean;
}

/** A word an exercise is about, with the meaning the exercise gives it, if it gives one. */
interface TestedWord {
  ku: string;
  gloss?: string;
}

const list = (answer: string | string[]): string[] => (Array.isArray(answer) ? answer : [answer]);

function testedWords(ex: SoraniExercise): TestedWord[] {
  const pairs = ex.teach ?? ex.pairs;
  if (pairs) return pairs.map((p) => ({ ku: p.ku, gloss: p.en }));
  if (ex.questionKu) {
    // A true_false gloss may be the wrong one, so only a chosen meaning counts.
    return [{ ku: ex.questionKu, gloss: ex.type === 'multiple_choice' ? list(ex.correctAnswer)[0] : undefined }];
  }
  return ex.answerIn === 'ckb' ? list(ex.correctAnswer).map((ku) => ({ ku })) : [];
}

const senses = (gloss: string): string[] =>
  gloss.replace(/\([^)]*\)/g, '').split(/[,;]/).map((s) => s.replace(/\?/g, '').trim().toLowerCase()).filter(Boolean);

/** The one entry a tested word stands for, or undefined when there is none or more than one. */
export function resolveTested({ ku, gloss }: TestedWord, words: SoraniVocabWord[] = CKB_VOCABULARY): SoraniVocabWord | undefined {
  const wanted = gloss === undefined ? undefined : senses(gloss);
  const found = words.filter(
    (w) => w.wordKu === ku && (!wanted || senses(w.wordEn).some((s) => wanted.includes(s))),
  );
  return found.length === 1 ? found[0] : undefined;
}

/** One card for every word the lesson asks about, in lesson order. */
export const getCkbLessonTeachCards = (lessonId: string, lang: Lang = 'en'): SoraniTeachCard[] => {
  const taught = new Map<string, SoraniVocabWord>();
  for (const ex of getCkbExercisesForLesson(lessonId)) {
    for (const tested of testedWords(ex)) {
      const word = resolveTested(tested);
      if (word) taught.set(word.id, word);
    }
  }

  const explained = new Set<string>();
  return [...taught.values()].map((word) => {
    const notes = letterNotes(word.wordKu).filter((n) => !explained.has(n.letters));
    notes.forEach((n) => explained.add(n.letters));
    const arab = arabicForm(word);
    return {
      ku: word.wordKu,
      en: lang === 'tr' && word.wordTr ? word.wordTr : word.wordEn,
      vocabId: word.id,
      ...(arab !== undefined && { arab }),
      ...(notes.length > 0 && { note: notes.map((n) => n[lang]).join(' ') }),
      ...(word.awaitingReview !== undefined && { awaitingReview: true }),
    };
  });
};
