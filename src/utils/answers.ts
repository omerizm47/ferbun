import { Exercise, VocabWord } from '../data/types';
import { vocabulary as kurmanjiVocabulary } from '../data/vocabulary';

/**
 * Typed-answer checking.
 *
 * The circumflexed letters (ê, î, û) and ş/ç are separate letters, not
 * decorations: `se` (dog) ≠ `sê` (three), `jin` (woman) ≠ `jîn` (life),
 * `cil` (clothes) ≠ `çil` (forty). The checker therefore works in tiers:
 *
 *   1. Exact match after harmless normalisation (case, Unicode composition,
 *      sentence punctuation, quotes, Turkish-keyboard i/ı/İ, spacing).
 *   2. The same letters with different spacing (`roj baş` / `rojbaş`):
 *      accepted with a spelling note.
 *   3. Accents left off for learners who could not type them (`rojbas`):
 *      accepted with a spelling note, but only when the input drops accents
 *      and never adds or changes one, and is not itself a different word the
 *      track teaches. So `se` for `sê` and `sê` for `se` are both wrong.
 *
 * Grammar fill-ins (`strict`) stop after tier 1: there the diacritic *is*
 * the point being tested (copula `e` vs ezafe `ê`, `in` vs `în`).
 */

/** Harmless normalisation applied to both sides before any comparison. Real letters (ê, î, û, ş, ç) are kept. */
export function normalizeAnswer(s: string): string {
  return s
    .normalize('NFC')
    .replace(/İ/g, 'i') // Turkish-keyboard capital dotted I
    .toLowerCase()
    .replace(/i\u0307/g, 'i') // "İ".toLowerCase() on some engines gives i + combining dot
    .replace(/ı/g, 'i') // Turkish dotless ı, not a Kurdish letter
    .replace(/[’‘`´]/g, "'")
    .replace(/[.,!?;:¡¿…"“”«»]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Letters only: spacing, hyphens and apostrophes dropped. */
const lettersOf = (s: string) => normalizeAnswer(s).replace(/[\s\-']/g, '');

const plainLetter = (ch: string) => ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** True when `input` is `answer` with some accented letters typed plain (ş as s, ê as e), and nothing else changed. */
function onlyDropsAccents(input: string, answer: string): boolean {
  const a = Array.from(answer);
  const b = Array.from(input);
  return a.length === b.length && b.every((ch, i) => ch === a[i] || ch === plainLetter(a[i]));
}

const knownWordsByCorpus = new WeakMap<VocabWord[], Set<string>>();
/** Every headword a track teaches, in letters-only form (built once per corpus). */
function knownWords(words: VocabWord[]): Set<string> {
  let known = knownWordsByCorpus.get(words);
  if (!known) {
    known = new Set(words.map((v) => lettersOf(v.wordKu)));
    knownWordsByCorpus.set(words, known);
  }
  return known;
}

export interface TypedAnswerOptions {
  /** Grammar fill-ins: only an exact spelling passes. */
  strict?: boolean;
  /** The learner's track vocabulary, for telling a typing slip from a different word. Defaults to Kurmanji. */
  vocabulary?: VocabWord[];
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
  opts: TypedAnswerOptions = {},
): TypedAnswerResult {
  const answers = (Array.isArray(correct) ? correct : [correct]).filter((a) => typeof a === 'string');
  const expected = answers[0] ?? '';
  const target = normalizeAnswer(input);
  if (!target) return { correct: false, exact: false, expected };

  for (const a of answers) {
    if (normalizeAnswer(a) === target) return { correct: true, exact: true, expected: a };
  }
  if (opts.strict) return { correct: false, exact: false, expected };

  const letters = lettersOf(input);
  for (const a of answers) {
    if (lettersOf(a) === letters) return { correct: true, exact: false, expected: a };
  }

  // A plain spelling that is itself another taught word is a different word, not a typing limitation.
  if (knownWords(opts.vocabulary ?? kurmanjiVocabulary).has(letters)) return { correct: false, exact: false, expected };
  for (const a of answers) {
    if (onlyDropsAccents(letters, lettersOf(a))) return { correct: true, exact: false, expected: a };
  }

  return { correct: false, exact: false, expected };
}

/** Boolean convenience wrapper around {@link evaluateTypedAnswer}. */
export function checkTypedAnswer(
  input: string,
  correct: Exercise['correctAnswer'],
  opts: TypedAnswerOptions = {},
): boolean {
  return evaluateTypedAnswer(input, correct, opts).correct;
}

/** Human-readable form of a correct answer (joins multiple acceptable answers). */
export function displayAnswer(correct: Exercise['correctAnswer']): string {
  return Array.isArray(correct) ? correct.join(' / ') : correct;
}
