import { vocabulary } from '../data/vocabulary';
import { VocabWord } from '../data/types';
import { Lang } from '../i18n/types';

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

const sharesSense = (a: string, b: string) => {
  const sa = glossSenses(a);
  for (const x of glossSenses(b)) if (sa.has(x)) return true;
  return false;
};

/**
 * A card for the true/false swipe game. Half the time the real meaning is shown;
 * otherwise the meaning of a *different* word whose senses do not overlap with
 * the real one (and that is not the same Kurdish word), so "wrong" is never
 * actually right.
 */
export function makeRapidFireCard(lang: Lang, words: VocabWord[] = vocabulary, rand: () => number = Math.random): CardState {
  const word = words[Math.floor(rand() * words.length)];
  const correctMeaning = meaningOf(word, lang);
  if (rand() < 0.5 || words.length <= 1) {
    return { word, candidateMeaning: correctMeaning, isCandidateCorrect: true };
  }
  const candidates = words.filter(
    (w) => w.id !== word.id && w.wordKu !== word.wordKu && !sharesSense(meaningOf(w, lang), correctMeaning)
      && !sharesSense(w.wordEn, word.wordEn),
  );
  if (candidates.length === 0) {
    return { word, candidateMeaning: correctMeaning, isCandidateCorrect: true };
  }
  const wrong = candidates[Math.floor(rand() * candidates.length)];
  return { word, candidateMeaning: meaningOf(wrong, lang), isCandidateCorrect: false };
}

export interface CardState {
  word: VocabWord;
  candidateMeaning: string;
  isCandidateCorrect: boolean;
}
