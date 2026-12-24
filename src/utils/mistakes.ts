import { exercisePromptKu } from '../i18n/content';
import { Lang, UiStrings } from '../i18n/types';
import { Exercise } from '../data/types';

const firstAnswer = (v: string | string[] | undefined): string => (Array.isArray(v) ? v[0] : v) ?? '';

/**
 * Taught line and its meaning for the "look at these again" list at the end of
 * a lesson, always in the learner's bridge language.
 */
export function mistakePair(ex: Exercise, lang: Lang, t: UiStrings): { ku: string; gloss: string } {
  if (ex.type === 'true_false') {
    return {
      ku: exercisePromptKu(ex, lang) ?? '',
      gloss: ex.correctAnswer === 'True' ? t.exercises.true : t.exercises.false,
    };
  }
  if (ex.type === 'match_pairs' && ex.pairs) {
    return {
      ku: ex.pairs.map((p) => p.ku).join(', '),
      gloss: ex.pairs.map((p) => (lang === 'tr' && p.tr ? p.tr : p.en)).join(', '),
    };
  }
  if (ex.questionKu) {
    const ku = exercisePromptKu(ex, lang) ?? ex.questionKu;
    const gloss = firstAnswer(lang === 'tr' && ex.correctAnswerTr !== undefined ? ex.correctAnswerTr : ex.correctAnswer);
    return { ku, gloss };
  }
  const ku = firstAnswer(ex.correctAnswer);
  const question = (lang === 'tr' ? ex.questionTr : ex.questionEn) || ex.questionEn || '';
  const match = question.match(/["'«“](.+?)["'»”]/);
  let gloss = match ? match[1] : question;
  if (!match) {
    gloss = gloss
      .replace(/Translate to Kurdish:\s*/i, '')
      .replace(/Kürtçeye çevir:\s*/i, '')
      .replace(/How do you say\s*/i, '')
      .replace(/\s*in Kurdish\??/i, '')
      .replace(/\s*Kürtçe nasıl denir\??/i, '')
      .replace(/Tamamla:\s*/i, '')
      .replace(/Complete:\s*/i, '');
  }
  return { ku, gloss };
}
