import type { TrackContent } from '../../data/tracks';
import type { VocabMastery, VocabWord } from '../../data/types';
import { vocabIdsForKurdish } from '../../stores/progressStore';
import { shuffle } from '../../utils/shuffle';
import { isUnitUnlocked } from '../../utils/unlock';

/** With fewer words than this a round goes in circles, so others are mixed in. */
export const MIN_WORDS = 12;

/**
 * The words a round asks: those the learner has met, and while these are few,
 * others that the units open to them teach. `met` is how many are of the first kind.
 */
export function marathonWords(
  { vocabulary, courses, getLessonTeachCards }: Pick<TrackContent, 'vocabulary' | 'courses' | 'getLessonTeachCards'>,
  mastery: Record<string, VocabMastery>,
  isPassed: (lessonId: string) => boolean,
): { words: VocabWord[]; met: number } {
  const met = vocabulary.filter((word) => mastery[word.id]);
  if (met.length >= MIN_WORDS) return { words: met, met: met.length };

  const openLessons = courses.flatMap((course, ci) =>
    course.units.filter((_, ui) => isUnitUnlocked(ci, ui, isPassed, courses)).flatMap((unit) => unit.lessons));
  const taught = new Set(openLessons.flatMap((lesson) =>
    getLessonTeachCards(lesson.id).flatMap((card) => vocabIdsForKurdish(card.ku, vocabulary, card.en))));
  const others = shuffle(vocabulary.filter((word) => taught.has(word.id) && !mastery[word.id]));
  const words = [...met, ...others].slice(0, MIN_WORDS);
  // Only a corpus whose first unit teaches no listed word gets here.
  return { words: words.length > 0 ? words : vocabulary, met: met.length };
}
