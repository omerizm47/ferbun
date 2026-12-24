import type { Exercise, MatchPair, VocabWord } from '../../data/types';
import type { Lang } from '../../i18n/types';
import { exercisePrompt } from '../../i18n/content';
import { normalizeAnswer, ReviewEntry, reviewEntry } from '../../utils/answers';

/** An exercise that was not right at the first try. */
export interface Missed {
  exercise: Exercise;
  /** For a matching exercise, the pairs that took more than one try. */
  pairs?: MatchPair[];
}

export interface Meaning {
  ku: string;
  gloss: string;
}

export const pairMeaning = (pair: MatchPair, lang: Lang): Meaning => ({
  ku: pair.ku,
  gloss: (lang === 'tr' && pair.tr) || pair.en,
});

/**
 * What to take away from a missed exercise. A question that describes a
 * situation ("You are leaving. What do you say?") does not say what its answer
 * means; the teach card for that answer does.
 */
function takeaway(exercise: Exercise, lang: Lang, vocabulary: VocabWord[]): ReviewEntry {
  const entry = reviewEntry(exercise, lang, vocabulary);
  if (entry.gloss !== exercisePrompt(exercise, lang)) return entry;
  const card = exercise.teach?.find(({ ku }) => normalizeAnswer(ku) === normalizeAnswer(entry.ku));
  return card ? { ...entry, gloss: pairMeaning(card, lang).gloss } : entry;
}

/** The words behind a miss, for the review deck. Each goes with its gloss, which tells homonyms apart. */
export function missedWords({ exercise, pairs }: Missed, lang: Lang, vocabulary: VocabWord[]): Meaning[] {
  if (pairs) return pairs.map((pair) => pairMeaning(pair, lang));
  const { words, gloss } = takeaway(exercise, lang, vocabulary);
  return words.map((ku) => {
    // In a sentence with a blank the gloss is the whole sentence; the card of the word says what the word means.
    const card = exercise.teach?.find((c) => normalizeAnswer(c.ku) === normalizeAnswer(ku));
    return card ? { ku, gloss: pairMeaning(card, lang).gloss } : { ku, gloss };
  });
}

/** The "needs review" list of the finish screen. Two exercises about one word make one line. */
export function missedMeanings(missed: Missed[], lang: Lang, vocabulary: VocabWord[]): Meaning[] {
  const lines = missed.flatMap(({ exercise, pairs }) => {
    if (pairs) return pairs.map((pair) => pairMeaning(pair, lang));
    const { ku, gloss } = takeaway(exercise, lang, vocabulary);
    return [{ ku, gloss }];
  });
  return [...new Map(lines.map((line) => [`${line.ku}\n${line.gloss}`, line])).values()];
}
