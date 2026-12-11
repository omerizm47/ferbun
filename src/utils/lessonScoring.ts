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

/** Bonus for a streak of right answers in one lesson (lessons hold 4 to 7 exercises). */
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

/** XP a lesson run is worth (before subtracting what earlier runs already earned). */
export function lessonXp(score: number, maxCombo: number): number {
  return (score >= 100 ? XP_PER_PERFECT_LESSON : XP_PER_LESSON) + comboBonusXp(maxCombo);
}
