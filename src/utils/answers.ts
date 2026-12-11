import { Exercise } from '../data/types';
import { vocabulary } from '../data/vocabulary';

/**
 * Typed-answer checking for a Kurmanji course.
 *
 * Kurmanji's circumflexed letters (ê, î, û) and ş/ç are separate letters, not
 * decorations: `se` (dog) ≠ `sê` (three), `jin` (woman) ≠ `jîn` (life),
 * `cil` (clothes) ≠ `çil` (forty). The checker therefore works in two tiers:
 *
 *   1. Exact match after harmless normalisation (case, whitespace, Unicode
 *      composition, trailing punctuation, quotes, Turkish-keyboard i/ı/İ).
 *   2. Lenient match for learners who simply could not type the special
 *      letters: the answer is accepted *with a spelling note* when, and only
 *      when, the input contains none of ê/î/û/ş/ç AND the input is not itself
 *      a different Kurmanji word the course teaches. So `rojbas` → accepted,
 *      "correct spelling: rojbaş"; but `se` for `sê` is a different word and
 *      is marked wrong.
 *
 * Grammar fill-ins (`strict`) skip tier 2 entirely: there the diacritic *is*
 * the point being tested (copula `e` vs ezafe `ê`, `in` vs `în`).
 */

const KURDISH_SPECIAL = /[êîûşç]/;

/** Harmless normalisation applied to both sides before any comparison. */
export function normalizeAnswer(s: string): string {
  let out = typeof s.normalize === 'function' ? s.normalize('NFC') : s;
  out = out
    .replace(/İ/g, 'i') // Turkish-keyboard capital dotted I
    .toLowerCase()
    .replace(/i̇/g, 'i') // "İ".toLowerCase() on some engines → i + combining dot
    .replace(/ı/g, 'i') // Turkish dotless ı — not a Kurmanji letter
    .replace(/[’‘`´]/g, "'")
    .replace(/[“”«»"]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[.,!?;:…]+$/g, '') // trailing punctuation only
    .trim();
  return out;
}

/** Collapse the Kurmanji special letters onto their plain-Latin keyboard look-alikes. */
export function foldKurdish(s: string): string {
  return s
    .replace(/ê/g, 'e')
    .replace(/î/g, 'i')
    .replace(/û/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ç/g, 'c');
}

let knownWords: Set<string> | null = null;
/** Every Kurmanji headword the course teaches, normalised (built lazily once). */
function knownKurdishWords(): Set<string> {
  if (!knownWords) {
    knownWords = new Set(vocabulary.map((v) => normalizeAnswer(v.wordKu)));
  }
  return knownWords;
}

export interface TypedAnswerResult {
  /** The answer is accepted. */
  correct: boolean;
  /** Accepted letter-for-letter; false means accepted only via the lenient tier. */
  exact: boolean;
  /** The canonical answer to show the learner (the matched one when correct). */
  expected: string;
}

export function evaluateTypedAnswer(
  input: string,
  correct: Exercise['correctAnswer'],
  opts: { strict?: boolean } = {},
): TypedAnswerResult {
  const answers = (Array.isArray(correct) ? correct : [correct]).filter((a) => typeof a === 'string');
  const expected = answers[0] ?? '';
  const target = normalizeAnswer(input);
  if (!target) return { correct: false, exact: false, expected };

  for (const a of answers) {
    if (normalizeAnswer(a) === target) return { correct: true, exact: true, expected: a };
  }

  if (!opts.strict && !KURDISH_SPECIAL.test(target)) {
    for (const a of answers) {
      const na = normalizeAnswer(a);
      if (foldKurdish(na) !== target) continue;
      // The plain spelling is itself another word the course teaches → it is
      // a genuinely different word, not a typing limitation.
      if (knownKurdishWords().has(target) && target !== na) continue;
      return { correct: true, exact: false, expected: a };
    }
  }

  return { correct: false, exact: false, expected };
}

/** Boolean convenience wrapper around {@link evaluateTypedAnswer}. */
export function checkTypedAnswer(
  input: string,
  correct: Exercise['correctAnswer'],
  opts: { strict?: boolean } = {},
): boolean {
  return evaluateTypedAnswer(input, correct, opts).correct;
}

/** Human-readable form of a correct answer (joins multiple acceptable answers). */
export function displayAnswer(correct: Exercise['correctAnswer']): string {
  return Array.isArray(correct) ? correct.join(' / ') : correct;
}
