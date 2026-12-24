import { Exercise, VocabWord } from '../data/types';
import { vocabulary as kurmanjiVocabulary } from '../data/vocabulary';
import {
  exerciseExplanation, exercisePrompt, exercisePromptKu, resolveChoices, resolveTypedAnswer, vocabGloss,
} from '../i18n/content';
import type { Lang } from '../i18n/types';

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
 *      and never adds or changes one, and no word of it is a different word
 *      the track teaches. So `se` for `sê` and `sê` for `se` are both wrong,
 *      and so is `navê we` (your name) for `navê wê` (her name).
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

/** The words of a text, each with the stretch of letters it stands on: "navê wê" is navê on 0-4 and wê on 4-6. */
function wordSpans(s: string): { word: string; from: number; to: number }[] {
  let at = 0;
  return normalizeAnswer(s).split(/[\s-]+/).map(lettersOf).filter(Boolean)
    .map((word) => ({ word, from: at, to: (at += word.length) }));
}

/**
 * True when the input, known to lack accents the answer has, spells a different
 * word the track teaches: a plain spelling that is itself a headword is that
 * word, not a typing limitation. Words are compared where both texts have one on
 * the same letters, so `navê we` is caught inside a phrase as `we` is alone.
 * `within` limits the check to that stretch of letters and the words touching it.
 */
function spellsTaughtWord(input: string, answer: string, known: Set<string>, within = { from: 0, to: Infinity }): boolean {
  if (known.has(lettersOf(input).slice(within.from, within.to))) return true;
  const meant = wordSpans(answer);
  return wordSpans(input).some(({ word, from, to }) =>
    from < within.to && to > within.from && known.has(word)
    && meant.some((m) => m.from === from && m.to === to && m.word !== word));
}

const DIGRAPH = /ll|rr/;
const undouble = (s: string) => s.replace(/ll/g, 'l').replace(/rr/g, 'r');

/** True when the two differ in l/ll or r/rr. Accents may be missing as well; any other difference disqualifies. */
function differsInDigraph(input: string, answer: string): boolean {
  return input.length !== answer.length && onlyDropsAccents(undouble(input), undouble(answer));
}

interface Corpus {
  /** Every headword a track teaches, in letters-only form. */
  known: Set<string>;
  /** The track spells two sounds with ll and rr (Sorani does, Kurmanji does not). */
  digraphs: boolean;
}
const corpusCache = new WeakMap<VocabWord[], Corpus>();
function corpusOf(words: VocabWord[]): Corpus {
  let corpus = corpusCache.get(words);
  if (!corpus) {
    const known = new Set(words.map((v) => lettersOf(v.wordKu)));
    corpus = { known, digraphs: [...known].some((w) => DIGRAPH.test(w)) };
    corpusCache.set(words, corpus);
  }
  return corpus;
}

const answerList = (correct: Exercise['correctAnswer'] | undefined): string[] =>
  (Array.isArray(correct) ? correct : [correct]).filter((a): a is string => typeof a === 'string');

export interface TypedAnswerOptions {
  /** Grammar fill-ins: only an exact spelling passes. */
  strict?: boolean;
  /** The learner's track vocabulary, for telling a typing slip from a different word. Defaults to Kurmanji. */
  vocabulary?: VocabWord[];
}

/**
 * What separates the typed answer from the expected one:
 *   'spacing'  accepted, the letters are right and only the spaces or hyphens differ;
 *   'accents'  accepted, accented letters were typed plain;
 *   'digraph'  not accepted, l stands for ll or r for rr (or the reverse),
 *              which are different sounds in Sorani.
 */
export type AnswerNote = 'spacing' | 'accents' | 'digraph';

export interface TypedAnswerResult {
  /** The answer is accepted. */
  correct: boolean;
  /** Accepted letter-for-letter; false means accepted only via the lenient tier. */
  exact: boolean;
  /** The canonical answer to show the learner (the matched one when correct). */
  expected: string;
  /** Absent when the answer is exact, or wrong for any other reason. */
  note?: AnswerNote;
}

export function evaluateTypedAnswer(
  input: string,
  correct: Exercise['correctAnswer'],
  opts: TypedAnswerOptions = {},
): TypedAnswerResult {
  const answers = answerList(correct);
  const wrong: TypedAnswerResult = { correct: false, exact: false, expected: answers[0] ?? '' };
  const target = normalizeAnswer(input);
  if (!target) return wrong;

  for (const a of answers) {
    if (normalizeAnswer(a) === target) return { correct: true, exact: true, expected: a };
  }
  if (opts.strict) return wrong;

  const letters = lettersOf(input);
  for (const a of answers) {
    if (lettersOf(a) === letters) return { correct: true, exact: false, expected: a, note: 'spacing' };
  }

  const corpus = corpusOf(opts.vocabulary ?? kurmanjiVocabulary);
  const plain = answers.find((a) => onlyDropsAccents(letters, lettersOf(a)) && !spellsTaughtWord(input, a, corpus.known));
  if (plain !== undefined) return { correct: true, exact: false, expected: plain, note: 'accents' };

  const near = corpus.digraphs ? answers.find((a) => differsInDigraph(letters, lettersOf(a))) : undefined;
  return near === undefined ? wrong : { correct: false, exact: false, expected: near, note: 'digraph' };
}

/** Boolean convenience wrapper around {@link evaluateTypedAnswer}. */
export function checkTypedAnswer(
  input: string,
  correct: Exercise['correctAnswer'],
  opts: TypedAnswerOptions = {},
): boolean {
  return evaluateTypedAnswer(input, correct, opts).correct;
}

const BLANK = /_{2,}/;

/** The text a prompt puts in quotes, or undefined. A quote is closed only by its own kind, so the apostrophe in "o'clock" ends nothing. */
export function quotedText(prompt: string): string | undefined {
  for (const quote of [/"([^"]+)"/g, /“([^”]+)”/g, /«([^»]+)»/g]) {
    const found = Array.from(prompt.matchAll(quote), (m) => m[1]);
    if (found.length > 0) return found.join(' / ');
  }
  return undefined;
}

/** The text on either side of a fill-in's blank, wherever the blank is printed (the Kurdish line or the bridge prompt). */
function blankFrames(ex: Exercise): { before: string; after: string }[] {
  return [ex.questionKu, ex.questionEn, ex.questionTr].flatMap((text) => {
    const sentence = text === undefined ? '' : (quotedText(text) ?? text);
    const blank = sentence.match(BLANK);
    if (!blank || blank.index === undefined) return [];
    return [{ before: sentence.slice(0, blank.index), after: sentence.slice(blank.index + blank[0].length) }];
  });
}

/**
 * Checks a fill-in. The learner may type the missing piece alone, the word it
 * belongs to (`serê` for `Ser__`), or the sentence with the blank filled in.
 * `correct` is the answer in the learner's bridge language (resolveTypedAnswer).
 *
 * A grammar blank wants its own letters exact, because the ending is what it
 * tests. The words printed around it are not being tested, so accents missing
 * from those are only noted.
 */
export function evaluateFillBlank(
  exercise: Exercise,
  input: string,
  correct: Exercise['correctAnswer'],
  vocabulary?: VocabWord[],
): TypedAnswerResult {
  const strict = !exercise.lenientSpelling;
  // An ending is often written with a hyphen in front: "-ê".
  const typed = input.trim().replace(/^[-–]+|[-–]+$/g, '');
  const alone = evaluateTypedAnswer(typed, correct, { strict, vocabulary });
  const letters = lettersOf(typed);
  if (alone.correct || !letters) return alone;

  // Every way to write the answer together with what is printed around the blank: its own word, or the whole sentence.
  const filled = blankFrames(exercise).flatMap(({ before, after }) => {
    const word = { before: (before.match(/\S*$/) ?? [''])[0], after: (after.match(/^[^\s.,!?]*/) ?? [''])[0] };
    return [word, { before, after }]
      .filter((frame) => lettersOf(frame.before) || lettersOf(frame.after)) // nothing around the blank: checked above
      .flatMap((frame) => answerList(correct).map((answer) => {
        const from = lettersOf(frame.before).length;
        return { text: `${frame.before}${answer}${frame.after}`.trim(), blank: { from, to: from + lettersOf(answer).length } };
      }));
  });

  // The tiers of a typed answer, each tried on every accepted answer first: `ku derê` is not `kû derê` without its hat.
  const exact = filled.find(({ text }) => normalizeAnswer(text) === normalizeAnswer(typed));
  if (exact) return { correct: true, exact: true, expected: exact.text };
  const spaced = filled.find(({ text }) => lettersOf(text) === letters);
  if (spaced) return { correct: true, exact: false, expected: spaced.text, note: 'spacing' };

  const { known } = corpusOf(vocabulary ?? kurmanjiVocabulary);
  const plain = filled.find(({ text, blank }) => {
    if (!onlyDropsAccents(letters, lettersOf(text))) return false;
    if (letters.slice(blank.from, blank.to) === lettersOf(text).slice(blank.from, blank.to)) return true;
    return !strict && !spellsTaughtWord(typed, text, known, blank);
  });
  return plain ? { correct: true, exact: false, expected: plain.text, note: 'accents' } : alone;
}

/** The form to show as the correct answer: the one the course teaches, which every list of accepted answers puts first. */
export function displayAnswer(correct: Exercise['correctAnswer']): string {
  return answerList(correct)[0] ?? '';
}

/** One line of the "needs review" list at the end of a lesson. */
export interface ReviewEntry {
  /** The taught line, always a correct one: a fill-in has its blank filled. */
  ku: string;
  /** What it means, in the learner's bridge language. */
  gloss: string;
  /** Kurdish forms to look up for the review deck. Forms that are no headword match nothing there. */
  words: string[];
}

/**
 * What a learner should take away from an exercise they missed. `vocabulary` is
 * the track's own word list: a false statement ("na = yes") has to be answered
 * with what the word does mean, and only the list knows that.
 */
export function reviewEntry(ex: Exercise, lang: Lang, vocabulary: VocabWord[]): ReviewEntry {
  const promptKu = exercisePromptKu(ex, lang) ?? '';
  const prompt = exercisePrompt(ex, lang) ?? '';
  const asked = quotedText(prompt) ?? prompt;

  switch (ex.type) {
    case 'true_false': {
      const taught = ex.teach?.[0];
      if (taught) return { ku: taught.ku, gloss: (lang === 'tr' && taught.tr) || taught.en, words: [taught.ku] };
      const [ku, meaning = ''] = promptKu.split('=').map((part) => part.trim());
      const found = vocabulary.filter((w) => normalizeAnswer(w.wordKu) === normalizeAnswer(ku));
      const gloss = ex.correctAnswer === 'True' && meaning
        ? meaning
        : found.map((w) => vocabGloss(w, lang)).join('; ') || exerciseExplanation(ex, lang) || '';
      return { ku, gloss, words: [ku] };
    }
    case 'match_pairs': {
      const pairs = ex.pairs ?? [];
      return {
        ku: pairs.map((p) => p.ku).join(', '),
        gloss: pairs.map((p) => (lang === 'tr' && p.tr ? p.tr : p.en)).join(', '),
        words: pairs.map((p) => p.ku),
      };
    }
    case 'fill_blank': {
      const answer = displayAnswer(resolveTypedAnswer(ex, lang));
      return {
        ku: promptKu.replace(BLANK, answer),
        gloss: asked.replace(BLANK, answer),
        // An empty card list says the blank is an ending, which may be spelled like a word: "me" (am) / "me" (our).
        words: BLANK.test(promptKu) && ex.teach?.length !== 0 ? [answer] : [],
      };
    }
    case 'word_order':
      // Tiles in the wrong order say nothing about which words were forgotten.
      return { ku: displayAnswer(ex.correctAnswer), gloss: asked, words: [] };
    default: {
      if (promptKu) {
        // Where the right option is a reply in Kurdish, only the card says what the prompt means.
        const card = ex.teach?.find((c) => normalizeAnswer(c.ku) === normalizeAnswer(promptKu));
        const meaning = card && ((lang === 'tr' && card.tr) || card.en);
        return { ku: promptKu, gloss: meaning ?? displayAnswer(resolveChoices(ex, lang).correct), words: [promptKu] };
      }
      // The two languages can ask for different answers: letters English lacks, letters Turkish lacks.
      const ku = displayAnswer(resolveTypedAnswer(ex, lang));
      return { ku, gloss: asked, words: [ku] };
    }
  }
}

/** The separate senses of a gloss. A note in brackets stays with its sense, because "yüz (sayı)" and "yüz (surat)" are not one meaning. */
const sensesOf = (gloss: string): string[] =>
  gloss.split(/[,;/](?![^(]*\))/).map(normalizeAnswer).filter(Boolean);

/** Every word that is a right answer to "how do you say <meaning>?": its gloss covers all the senses asked for. */
export function wordsMeaning(meaning: string, words: VocabWord[], lang: Lang): VocabWord[] {
  const asked = sensesOf(meaning);
  if (asked.length === 0) return [];
  return words.filter((w) => {
    const senses = new Set(sensesOf(vocabGloss(w, lang)));
    return asked.every((sense) => senses.has(sense));
  });
}

/** Other words that answer this word's meaning side just as well (se / kûçik for "dog"), for the "also: kûçik" hint. */
export const sameMeaningWords = (word: VocabWord, words: VocabWord[], lang: Lang): VocabWord[] =>
  wordsMeaning(vocabGloss(word, lang), words, lang).filter((w) => w.wordKu !== word.wordKu);

/** Other entries spelled exactly like this one (roj "sun" / roj "day"), so a card can say which is meant. */
export const homographsOf = (word: VocabWord, words: VocabWord[]): VocabWord[] =>
  words.filter((w) => w.id !== word.id && w.wordKu === word.wordKu);
