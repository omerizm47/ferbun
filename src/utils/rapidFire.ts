import { VocabWord } from '../data/types';
import { Lang } from '../i18n/types';
import { shuffle } from './shuffle';

/** A word's meaning in the bridge language. */
const meaningOf = (w: VocabWord, lang: Lang) => (lang === 'tr' ? w.wordTr || w.wordEn : w.wordEn);

/**
 * The individual senses of a gloss, for comparing meanings: "dost, arkadaş" →
 * {dost, arkadaş}; "yüz (surat)" → {yüz}. Two words whose senses overlap are
 * not a fair "wrong" pairing (heval / dost are both "friend").
 */
export function glossSenses(gloss: string): Set<string> {
  return new Set(
    gloss
      .toLocaleLowerCase()
      .replace(/\([^)]*\)/g, ' ')
      .split(/[,;/]/)
      .map((p) => p.trim())
      .filter(Boolean),
  );
}

/** Senses of every word in both languages, worked out once: a card compares its word with the whole corpus. */
const sensesByWord = new WeakMap<VocabWord, Set<string>[]>();
function sensesOf(w: VocabWord): Set<string>[] {
  let senses = sensesByWord.get(w);
  if (!senses) {
    senses = [glossSenses(w.wordEn), glossSenses(w.wordTr ?? '')];
    sensesByWord.set(w, senses);
  }
  return senses;
}

const overlap = (a: Set<string>, b: Set<string>) => [...a].some((sense) => b.has(sense));

/** The words mean the same in either language: qedeh "cup" and cam "glass" are both "bardak". */
function sharesSense(a: VocabWord, b: VocabWord): boolean {
  const [en, tr] = sensesOf(a);
  const [otherEn, otherTr] = sensesOf(b);
  return overlap(en, otherEn) || overlap(tr, otherTr);
}

/** "adj/adv" and "adj" can stand in the same place. */
const samePartOfSpeech = (a: VocabWord, b: VocabWord) =>
  a.partOfSpeech.split('/').some((part) => b.partOfSpeech.split('/').includes(part));

/**
 * The words can be called synonyms. One language alone cannot tell: "yemek" is
 * both to eat and food, and "yer" is both a place and the ground.
 */
export function areSynonyms(a: VocabWord, b: VocabWord): boolean {
  const [en, tr] = sensesOf(a);
  const [otherEn, otherTr] = sensesOf(b);
  return samePartOfSpeech(a, b) && overlap(en, otherEn) && (tr.size === 0 || otherTr.size === 0 || overlap(tr, otherTr));
}

/** Fewer than this many lookalikes and the same wrong meanings would come round again and again. */
const MIN_POOL = 3;
/** How often a wrong meaning comes from the word's own theme, the hardest kind to turn down. */
const SAME_THEME_SHARE = 0.4;

/**
 * A card for the true/false swipe game. Half the time the real meaning is shown;
 * otherwise the meaning of a *different* word whose senses do not overlap with
 * the real one, nor with any other word of the same spelling, so "wrong" is
 * never actually right. The wrong meaning is of the same part of speech where
 * there are enough of them: "to go: cheese" can be turned down without knowing
 * the word.
 *
 * `words` are the ones the round asks, and wrong meanings come from them first: a
 * meaning the learner has never seen would give itself away. `corpus` is every
 * word of the track. It fills in where the round has too few of a kind, and it
 * knows the homonyms the round does not ask.
 */
export function makeRapidFireCard(
  word: VocabWord,
  lang: Lang,
  words: VocabWord[],
  corpus: VocabWord[] = words,
  rand: () => number = Math.random,
): CardState {
  const right: CardState = { word, candidateMeaning: meaningOf(word, lang), isCandidateCorrect: true };
  if (rand() < 0.5) return right;
  const homonyms = corpus.filter((w) => w.wordKu === word.wordKu);
  const fair = (w: VocabWord) => w !== word && !homonyms.some((h) => h === w || sharesSense(h, w));
  const alike = (w: VocabWord) => fair(w) && samePartOfSpeech(w, word);
  const closest = (w: VocabWord) => alike(w) && w.theme === word.theme;
  const sources = [words.filter(alike), corpus.filter(alike)];
  if (rand() < SAME_THEME_SHARE) sources.unshift(words.filter(closest), corpus.filter(closest));
  const pool = sources.find((p) => p.length >= MIN_POOL) ?? corpus.filter(fair);
  if (pool.length === 0) return right;
  const wrong = pool[Math.floor(rand() * pool.length)];
  return { word, candidateMeaning: meaningOf(wrong, lang), isCandidateCorrect: false };
}

/**
 * Deals the words like a pack of cards: every one of them comes up before any
 * comes up again, and never twice in a row.
 */
export function dealWords(words: VocabWord[]): () => VocabWord {
  let pack: VocabWord[] = [];
  let last: VocabWord | undefined;
  return () => {
    if (pack.length === 0) {
      pack = shuffle(words);
      // Dealt from the end, so the last one is next.
      if (pack.length > 1 && pack[pack.length - 1] === last) pack.reverse();
    }
    last = pack.pop()!;
    return last;
  };
}

export interface CardState {
  word: VocabWord;
  candidateMeaning: string;
  isCandidateCorrect: boolean;
}
