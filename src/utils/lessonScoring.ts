import type { TrackContent } from '../data/tracks';
import { XP_PER_LESSON, XP_PER_PERFECT_LESSON } from '../theme';

/**
 * Lesson score (0 to 100): the share of a lesson's exercises answered right on the
 * first try. A missed exercise is re-queued and must still be answered, but it
 * counts as one miss however many retries it takes, so the score always
 * agrees with the "x / n correct" shown beside it.
 */
export function lessonScore(totalExercises: number, uniqueMistakes: number): number {
  if (totalExercises <= 0) return 100;
  const missed = Math.min(Math.max(0, uniqueMistakes), totalExercises);
  return Math.round(((totalExercises - missed) / totalExercises) * 100);
}

/** Bonus for a perfect lesson, by how many right answers in a row it took (lessons hold 4 to 7 exercises). */
export function comboBonusXp(maxCombo: number): number {
  if (maxCombo >= 7) return 5;
  if (maxCombo >= 5) return 3;
  return 0;
}

/** Correct answers needed to pass a story's comprehension quiz (two thirds, rounded up). */
export function storyPassMark(totalQuestions: number): number {
  return Math.ceil((totalQuestions * 2) / 3);
}

/** A story counts as read (XP, badge, ✓ in the list) only when its quiz was passed. */
export function storyPassed(correct: number, totalQuestions: number): boolean {
  return totalQuestions <= 0 || correct >= storyPassMark(totalQuestions);
}

/**
 * XP a lesson run is worth (before subtracting what earlier runs already earned).
 * Fewer mistakes never pay less: with a mistake it runs from half to all of
 * XP_PER_LESSON by score, and the combo bonus belongs to perfect runs alone. A
 * combo in any other run says where the mistakes fell, not how many there were.
 */
export function lessonXp(score: number, maxCombo: number): number {
  if (score >= 100) return XP_PER_PERFECT_LESSON + comboBonusXp(maxCombo);
  return Math.round(XP_PER_LESSON * (0.5 + Math.max(0, score) / 200));
}

/** The most a lesson of this length can ever pay as a best score. */
export const maxLessonXp = (totalExercises: number): number => lessonXp(100, totalExercises);

/** What the smallest lesson of a course pays for a run without mistakes, to measure a daily goal against. */
export function smallestPerfectLesson({ courses, getExercisesForLesson }: Pick<TrackContent, 'courses' | 'getExercisesForLesson'>): number {
  const sizes = courses.flatMap((c) => c.units.flatMap((u) => u.lessons)).map((l) => getExercisesForLesson(l.id).length);
  return Math.min(...sizes.filter((n) => n > 0).map(maxLessonXp));
}
