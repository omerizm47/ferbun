/** From this text size on, a screen leaves out what is only nice to have, so that the words themselves stay in view. */
export const LARGE_TEXT = 1.4;

/**
 * Letter widths in em, for the heaviest weight in use. Measured on the iPhone's
 * own font and rounded up, because other phones bring other ones.
 */
const WIDTHS: [RegExp, number][] = [
  [/[iîıjlIÎİ.,:;!’'\s]/, 0.29],
  [/[frt()\-/]/, 0.4],
  [/[mwMW←→]/, 0.96],
  [/[A-ZÇÊĞÖŞÛÜ0-9]/, 0.74],
];
const OTHER_WIDTH = 0.61;

const textWidth = (text: string): number =>
  [...text].reduce((sum, letter) => sum + (WIDTHS.find(([letters]) => letters.test(letter))?.[1] ?? OTHER_WIDTH), 0);

/** Keeps a short label on one line. */
export const unbroken = (label: string): string => label.replace(/ /g, '\u00a0');

/**
 * Width in em of the longest word. A text wraps between its words, so this is
 * what has to fit on one line. Words tied by `unbroken` count as one.
 */
export const longestWord = (text: string): number => Math.max(0, ...text.split(/[ \n]+/).map(textWidth));

/**
 * The largest font size up to `max` at which no word has to be split: the rest of
 * it would stand on the next line without a hyphen, like a word of its own.
 * `scale` is what the system makes of the size, the learner's text size up to
 * the text's own limit.
 */
export const fitWords = (text: string, max: number, room: number, scale: number): number =>
  Math.min(max, Math.floor(room / (longestWord(text) * scale)));

/**
 * How two buttons share a row: with their icons, with the labels alone, or not
 * at all, and then they go under one another. `fontSize` is the size on screen,
 * `room` what one button has for its content and `icon` the part of it an icon takes.
 */
export function pairLayout(labels: string[], fontSize: number, room: number, icon: number): 'icons' | 'labels' | 'stacked' {
  const needed = Math.max(...labels.map(longestWord)) * fontSize;
  if (needed <= room - icon) return 'icons';
  return needed <= room ? 'labels' : 'stacked';
}
