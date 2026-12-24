// Fêrbûn: Thackston's Sorani transcription into the Arabic-based alphabet most
// Sorani is written in.
// Source: the alphabet chart at p. 4, the letter shapes at pp. 5 and 6, and the
// Arabic column of the conversion table at pp. 88 and 89 (THK06).
//
// WHY THIS STARTS FROM `from` AND NOT FROM `wordKu`. The taught spelling has
// already lost letters the Arabic script keeps: x stands for both kh and gh, h
// for both h and the ḥ of ḥawt, and ayn is not written at all. The
// transcription still has them, so the conversion runs from there.
//
// WHAT THE RULES CANNOT KNOW. A transcription is one author's hearing of a word
// and a dictionary spelling is a convention, so the two part company on some
// words. The output was compared with headwords in Wiktionary (Central Kurdish
// in the English edition, Soranî in the Kurdish one), article titles in the
// Sorani Wikipedia and the dictionaries at lex.vejin.net. Where they write a word
// with other letters than the transcription, the vocabulary entry follows them
// already (its `dict` says so) and the rules give their spelling. Where only the
// Arabic script differs, the spelling of the dictionaries, or for qise-kirdin of
// the school books, is in ATTESTED below.
// __tests__/sorani.test.ts holds the list the output is checked against.

/** Digraphs come first in the scan, so kh is never read as k and h. */
const CONSONANTS: Record<string, string> = {
  ch: '\u0686', // چ
  gh: '\u063A', // غ
  kh: '\u062E', // خ
  sh: '\u0634', // ش
  zh: '\u0698', // ژ
  b: '\u0628', // ب
  d: '\u062F', // د
  f: '\u0641', // ف
  g: '\u06AF', // گ
  h: '\u0647', // ه, the letter of the Kurdistan Region's Unicode table, its school books and the press; Wikipedia uses U+06BE, ھ
  '\u1E25': '\u062D', // ḥ ح
  j: '\u062C', // ج
  k: '\u06A9', // ک
  l: '\u0644', // ل
  '\u0142': '\u06B5', // ł ڵ
  m: '\u0645', // م
  n: '\u0646', // ن
  p: '\u067E', // پ
  q: '\u0642', // ق
  r: '\u0631', // ر
  '\u0159': '\u0695', // ř ڕ
  s: '\u0633', // س
  t: '\u062A', // ت
  v: '\u06A4', // ڤ
  w: '\u0648', // و
  y: '\u06CC', // ی
  z: '\u0632', // ز
  '\u2018': '\u0639', // ‘ ع
};

const VOWELS: Record<string, string> = {
  a: '\u06D5', // ە
  '\u00E2': '\u0627', // â ا
  e: '\u06CE', // ێ
  '\u00EE': '\u06CC', // î ی
  o: '\u06C6', // ۆ
  u: '\u0648', // و
  '\u00FB': '\u0648\u0648', // û وو
};

const VOWEL_SEAT = '\u0626'; // ئ, which carries a vowel that opens a word
const TRILLED_R = '\u0695';

function convertWord(word: string): string {
  // "and" is the bare letter, with no seat under it.
  if (word === 'u') return VOWELS.u;

  let out = '';
  let i = 0;
  while (i < word.length) {
    const pair = word.slice(i, i + 2);
    if (pair.length === 2 && CONSONANTS[pair]) {
      out += CONSONANTS[pair];
      i += 2;
      continue;
    }
    const ch = word[i];
    if (ch === 'i') {
      // The short i is heard and not written, except where it opens or closes a word.
      if (i === 0) out += VOWEL_SEAT + VOWELS['\u00EE'];
      else if (i === word.length - 1) out += VOWELS['\u00EE'];
    } else if (VOWELS[ch]) {
      out += (i === 0 ? VOWEL_SEAT : '') + VOWELS[ch];
    } else if (CONSONANTS[ch]) {
      // Every r that opens a word is trilled and written so, which is why the
      // transcription does not mark it there.
      out += ch === 'r' && i === 0 ? TRILLED_R : CONSONANTS[ch];
    } else {
      throw new Error(`toArabicScript: no rule for "${ch}" in "${word}"`);
    }
    i += 1;
  }
  return out;
}

/**
 * Applies the letter rules to one of Thackston's transcriptions. Throws on a
 * character the chart has no row for. This is the rule output alone: a screen
 * wants {@link arabicForm}, which knows the exceptions.
 */
export const toArabicScript = (from: string): string =>
  from
    .normalize('NFC')
    .split(/[ -]/)
    .map(convertWord)
    .join(' ')
    .normalize('NFC');

/** Words the dictionaries, or for qise-kirdin the school books, spell differently from what the rules give, by vocabulary id. */
const ATTESTED: Record<string, string> = {
  'ckb-v256': '\u0695\u06C6\u0698\u0628\u0627\u0634', // roj baş ڕۆژباش, one word in Henbane Borîne
  'ckb-v098': '\u062D\u06D5\u0648\u0634\u06D5', // hewşe حەوشە, with the ḥ the transcription leaves undotted
  'ckb-v182': '\u062E\u06C6\u0634\u0648\u06CC\u0633\u062A\u0646', // xoş-wîstin خۆشویستن
  'ckb-v183': '\u0641\u06CE\u0631\u0628\u0648\u0648\u0646', // fêr-bûn فێربوون
  'ckb-v173': '\u0642\u0633\u06D5\u06A9\u0631\u062F\u0646', // qise-kirdin قسەکردن, one word in the school books
};

/** How a vocabulary entry is written in the Arabic-based script. */
export function arabicForm(word: { id: string; from: string }): string {
  return ATTESTED[word.id] ?? toArabicScript(word.from);
}
