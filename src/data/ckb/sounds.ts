// Fêrbûn: the two sounds the Sorani spelling here writes with a doubled letter.
// Source: Thackston p. 2 and p. 3 (THK06), where ł is the dark l of English
// "all" against a plain l, and ř a trill against a single tap. The p. 88 table
// writes them ll and rr, and they are letters of their own: he sets gul beside
// guł, chil beside chił and khor beside khoř as different words.
//
// A learner meets ll in the first lesson and cannot guess any of this, so the
// note is shown on the first card of a lesson that has the letter and under the
// answers where it matters. It names letters and no Sorani word, which keeps it
// bridge copy like every other explanation.

export type DoubleLetter = 'll' | 'rr';

export interface LetterNote {
  letters: DoubleLetter;
  en: string;
  tr: string;
}

export const DARK_L: LetterNote = {
  letters: 'll',
  en: 'Sorani has two l sounds. "ll" is the dark one, like the end of English "all". It counts as a letter of its own, so always write both l\u2019s.',
  tr: 'Sorancada iki l sesi var. "ll", "bal" kelimesindeki gibi kalın l\u2019dir. Ayrı bir harf sayılır; hep iki l ile yaz.',
};

export const TRILLED_R: LetterNote = {
  letters: 'rr',
  en: 'Sorani has two r sounds. "rr" is rolled, while a single r is one light tap. It counts as a letter of its own, so always write both r\u2019s.',
  tr: 'Sorancada iki r sesi var. "rr" dili titreterek söylenir, tek r ise kısa bir vuruştur. Ayrı bir harf sayılır; hep iki r ile yaz.',
};

/** The notes a Sorani word calls for, in the order its letters come. */
export function letterNotes(ku: string): LetterNote[] {
  return [DARK_L, TRILLED_R]
    .filter((note) => ku.includes(note.letters))
    .sort((a, b) => ku.indexOf(a.letters) - ku.indexOf(b.letters));
}
