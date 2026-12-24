// Fêrbûn: the orthography adopted for the Sorani track.
// Bound to Thackston pp. 88 to 89, "Conversion Table for the Sorani and
// Kurmanji Alphabets": his table maps Sorani onto the Latin alphabet Kurmanji
// already uses, so the Sorani track needs no character outside the 31 Hawar
// letters. Rows a through v are printed on 88, rows w, y, z, zh and ayn on 89.
// Conformance here is a legality check only: it says a string is spelled with
// characters this alphabet has. Meaning, idiom and register still need a native
// speaker.

import type { VocabWord } from './types';
import type { Lang } from '../i18n/types';
import { vocabGloss } from '../i18n/content';

export interface OrthographySpec {
  id: string;
  label: string;
  letters: string[];
  lettersUpper: string[];
  digraphs: string[];
  punctuation: string[];
  allowDigits: boolean;
  normalForm: 'NFC';
  losses: { what: string; src: string }[];
}

export const SORANI_LATIN: OrthographySpec = {
  id: 'ckb-latn',
  label: 'Sorani in the Kurmanji Latin alphabet (Thackston pp. 88 to 89)',
  // Accented letters are escaped so a lookalike cannot be pasted in unnoticed.
  // Excluded lookalikes: ı U+0131, İ U+0130, ș U+0219, ł U+0142, ř U+0159, and
  // every combining mark U+0300 to U+036F.
  letters: [
    'a', 'b', 'c', '\u00E7', 'd', 'e', '\u00EA', 'f', 'g', 'h', 'i', '\u00EE',
    'j', 'k', 'l', 'm', 'n', 'o', 'p', 'q', 'r', 's', '\u015F', 't', 'u',
    '\u00FB', 'v', 'w', 'x', 'y', 'z',
  ],
  lettersUpper: [
    'A', 'B', 'C', '\u00C7', 'D', 'E', '\u00CA', 'F', 'G', 'H', 'I', '\u00CE',
    'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', '\u015E', 'T', 'U',
    '\u00DB', 'V', 'W', 'X', 'Y', 'Z',
  ],
  // ş/Ş are U+015F/U+015E, cedilla, not U+0219/U+0218 comma below.
  // Two letters on disk, one phoneme each: ll is Thackston's ł and rr is his ř
  // (p. 88). Nothing in this codebase may fold them to l and r.
  digraphs: ['ll', 'rr'],
  // Hyphen, parentheses and digits are attested in the running Sorani sample at
  // p. 89 (11-î adarî 1970, (cêgirî berrêz); `_` carries the existing fill-blank
  // slot style; the apostrophe is deliberately absent because Thackston's table
  // marks ayn as "not indicated". Typographic dashes and curly quotes excluded.
  punctuation: [' ', '.', ',', '!', '?', ':', ';', '-', '(', ')', '"', '_'],
  allowDigits: true,
  normalForm: 'NFC',
  losses: [
    {
      what: 'Voiceless kh [x] and voiced gh [ɣ] both map to x, so that contrast is not written.',
      src: 'THK06:88',
    },
    {
      what: 'Ayn is "not indicated" in this alphabet, so it is absent from the Latin form.',
      src: 'THK06:89',
    },
  ],
};

// Minimal pairs from Thackston pp. 2 to 3, converted through his conversion
// table (pp. 88 to 89). The l/ł pairs are printed on 2, the r/ř pairs on 3.
// These are the evidence for the no-fold rule and double as legality fixtures.
// Residual ambiguity, recorded rather than solved: ll and rr cannot be told
// apart from a genuine doubled l or r, and p. 4 notes Kurdish has very few
// doubled consonants (the example is shâłłâ 'God willing'). No mechanical rule
// resolves the reading, so it is a speaker-review item, not a validator rule.
export const DIGRAPH_MINIMAL_PAIRS = [
  { plain: 'xor', digraph: 'xorr', gloss: 'sun / blood', src: 'THK06:3' },
  { plain: 'ber', digraph: 'berr', gloss: 'breast / rug', src: 'THK06:3' },
  { plain: 'gul', digraph: 'gull', gloss: 'leper / flower', src: 'THK06:2' },
  { plain: '\u00E7il', digraph: '\u00E7ill', gloss: 'forty / stalk', src: 'THK06:2' },
];

/**
 * Reports at most one orthography issue per string: an empty or whitespace-only
 * string trips ORTH-03, a non-NFC string trips ORTH-02, otherwise the first
 * illegal character trips ORTH-01.
 * Never rewrites the input and never collapses runs, so digraphs pass untouched.
 */
export function checkOrthography(
  text: string,
  spec: OrthographySpec,
): { code: 'ORTH-01' | 'ORTH-02' | 'ORTH-03'; detail: string }[] {
  const issues: { code: 'ORTH-01' | 'ORTH-02' | 'ORTH-03'; detail: string }[] = [];

  // First, because an empty string is already NFC and has no illegal character:
  // every check below it passes, and the entry would be reported as clean.
  if (text.trim() === '') {
    issues.push({ code: 'ORTH-03', detail: 'string is empty or whitespace only, expected a taught form' });
    return issues;
  }

  if (text.normalize('NFC') !== text) {
    issues.push({ code: 'ORTH-02', detail: 'string is not in Unicode NFC, store the precomposed form' });
    return issues;
  }

  const legal = new Set([...spec.letters, ...spec.lettersUpper, ...spec.punctuation]);
  const nfc = text.normalize('NFC');
  let i = 0;
  for (const ch of nfc) {
    const allowed = legal.has(ch) || (spec.allowDigits && ch >= '0' && ch <= '9');
    if (!allowed) {
      const hex = (ch.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, '0');
      issues.push({
        code: 'ORTH-01',
        detail: `character "${ch}" (U+${hex}) at index ${i} is outside the ${spec.label} inventory`,
      });
      break;
    }
    i += ch.length;
  }

  return issues;
}

/** The Kurdish letter fold: lowercase, NFC, then the five accented letters to their bases. It never touches ll or rr, which are separate phonemes (THK06:88), not decorated l and r. */
export function foldDiacritics(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFC')
    .replace(/\u00EA/g, 'e')
    .replace(/\u00EE/g, 'i')
    .replace(/\u00FB/g, 'u')
    .replace(/\u015F/g, 's')
    .replace(/\u00E7/g, 'c');
}

/**
 * The search fold: what is left of a text once a keyboard without the Kurdish
 * and Turkish letters has typed it. İ, I and ı all become i, and every accent
 * goes (ê î û ç ş, and ğ ö ü of the Turkish meanings). ll and rr stay as they
 * are, for the same reason as in foldDiacritics.
 */
export function searchFold(text: string): string {
  return lowercase(text).replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

/** Lowercase with the letters kept. JavaScript turns İ into i plus a combining dot, which no gloss contains. */
const lowercase = (text: string) => text.normalize('NFC').replace(/İ/g, 'i').toLowerCase();

/** Spaces, hyphens and apostrophes dropped, so "roj baş" finds rojbaş and "fêrbûn" finds "fêr bûn". */
const joined = (text: string) => text.replace(/[\s\-'’]/g, '');

const EXACT = 0;
const PREFIX = 1;
const CONTAINS = 2;
const NO_MATCH = 3;

/** How well one field of a word (its headword or its gloss) answers the query. Both arrive in the same letter form. */
function matchRank(field: string, query: string): number {
  const wanted = joined(query);
  // Each sense of a gloss counts as a whole answer: "house, home" is exact for
  // "home", "hair (on the head)" for "hair" and "to go" for "go".
  const senses = field.split(/[,;/]/).flatMap((sense) => {
    const bare = sense.replace(/\([^)]*\)/g, '').trim();
    return [sense.trim(), bare, bare.replace(/^to /, '')];
  }).concat(field).map(joined);
  if (senses.includes(wanted)) return EXACT;
  if (senses.some((sense) => sense.startsWith(wanted))) return PREFIX;
  // From a word start the spacing may differ; inside a word the text has to be
  // there as typed, or "ose" would find "to see".
  const words = field.split(/\s+/);
  const fromWordStart = words.some((_, i) => joined(words.slice(i).join('')).startsWith(wanted));
  return fromWordStart || field.includes(query) ? CONTAINS : NO_MATCH;
}

/**
 * Vocabulary search over the Kurdish word and its meaning in the learner's
 * bridge language, best match first: exact, then prefix, then contains, and
 * words the learner's own letters match before words that match only without
 * accents ("sê" lists sê before se). Equal matches keep the list's order. An
 * empty query returns every word.
 */
export function searchVocabulary(words: VocabWord[], query: string, lang: Lang): VocabWord[] {
  const typed = lowercase(query).replace(/\s+/g, ' ').trim();
  if (!joined(typed)) return words;
  const folded = searchFold(typed);

  return words
    .map((word) => {
      const fields = [word.wordKu, vocabGloss(word, lang)];
      const rank = Math.min(...fields.map((f) => matchRank(searchFold(f), folded)));
      const sameLetters = Math.min(...fields.map((f) => matchRank(lowercase(f), typed))) === rank;
      return { word, rank, score: rank * 2 + (sameLetters ? 0 : 1) };
    })
    .filter((m) => m.rank !== NO_MATCH)
    .sort((a, b) => a.score - b.score)
    .map((m) => m.word);
}
