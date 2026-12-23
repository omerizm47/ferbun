/**
 * Badge computation — derives earned badge IDs from the current progress state.
 *
 * Pure functions with no side effects. Every badge is a count that has to reach
 * a target, so the same table answers both "is it earned?" and "how far along?".
 * Callers diff the earned set against the stored one to celebrate new badges.
 *
 * The snapshot carries one entry per track. Counting badges sum across tracks,
 * so a second track can only ever add to them. The two completion badges ask
 * whether some track that has content in it is finished, never whether the
 * cross-track total is: with a rule whose denominator grew when a track was
 * added, a learner could move further from a badge they were about to earn.
 *
 * All thresholds are conservative first-ship values; tune them based on user
 * retention data once you have enough cohort signal.
 */

import { ALL_BADGES, BadgeDef } from '../data/badges';

/** Mastery level at which a word counts as mastered: known at first sight and at three reviews, 11 days apart in all. */
export const MASTERED_LEVEL = 4;

/** A track still being written has a story collection to finish once it holds this many. */
const STORY_COLLECTION_MIN = 10;

export interface BadgeCount {
  current: number;
  /** 0 when there is nothing to count towards, as in a track with no content. */
  target: number;
}

export interface BadgeProgress extends BadgeCount {
  def: BadgeDef;
  earned: boolean;
}

/** One track's stored progress alongside the size of that track's corpus. */
export interface TrackSnapshot {
  lessonProgress: Record<string, { completed: boolean; score?: number }>;
  vocabMastery: Record<string, { masteryLevel: number }>;
  completedStories: Record<string, boolean>;
  totalLessons: number;
  totalStories: number;
  /** False while the track has only a few stories: reading those is no story collection finished. */
  hasStoryCollection?: boolean;
}

export interface ProgressSnapshot {
  tracks: TrackSnapshot[];
  streakCount: number;
  maxComboEver?: number;
}

export function isStoryCollection(totalStories: number, status: 'complete' | 'in_progress'): boolean {
  return totalStories > 0 && (status === 'complete' || totalStories >= STORY_COLLECTION_MIN);
}

/** The track that is closest to finished. An empty track has nothing to finish, so it neither awards nor dilutes. */
function nearest(counts: BadgeCount[]): BadgeCount {
  return counts
    .filter((c) => c.target > 0)
    .reduce((best, c) => (best.target === 0 || c.current / c.target > best.current / best.target ? c : best), {
      current: 0,
      target: 0,
    });
}

/** Where every badge stands: badge id → how many of how many. */
export function badgeCounts(p: ProgressSnapshot): Map<string, BadgeCount> {
  let completedLessons = 0;
  let masteredWords = 0;
  let completedStories = 0;
  let bestScore = 0;
  const lessonsByTrack: BadgeCount[] = [];
  const storiesByTrack: BadgeCount[] = [];

  for (const track of p.tracks) {
    const lessonsDone = Object.values(track.lessonProgress).filter((l) => l.completed);
    const storiesDone = Object.values(track.completedStories).filter(Boolean).length;
    completedLessons += lessonsDone.length;
    masteredWords += Object.values(track.vocabMastery).filter((m) => m.masteryLevel >= MASTERED_LEVEL).length;
    completedStories += storiesDone;
    bestScore = Math.max(bestScore, ...lessonsDone.map((l) => l.score ?? 0));
    lessonsByTrack.push({ current: lessonsDone.length, target: track.totalLessons });
    if (track.hasStoryCollection !== false) storiesByTrack.push({ current: storiesDone, target: track.totalStories });
  }

  return new Map<string, BadgeCount>([
    // Learning
    ['first_lesson', { current: completedLessons, target: 1 }],
    ['ten_lessons', { current: completedLessons, target: 10 }],
    ['all_lessons', nearest(lessonsByTrack)],
    // Streak
    ['streak_3', { current: p.streakCount, target: 3 }],
    ['streak_7', { current: p.streakCount, target: 7 }],
    ['streak_30', { current: p.streakCount, target: 30 }],
    // Vocab
    ['vocab_10_mastered', { current: masteredWords, target: 10 }],
    ['vocab_50_mastered', { current: masteredWords, target: 50 }],
    // Quality
    ['perfect_lesson', { current: bestScore >= 100 ? 1 : 0, target: 1 }],
    ['combo_master', { current: p.maxComboEver ?? 0, target: 10 }],
    // Stories
    ['first_story', { current: completedStories, target: 1 }],
    ['all_stories', nearest(storiesByTrack)],
  ]);
}

export function computeBadges(p: ProgressSnapshot): Set<string> {
  const earned = new Set<string>();
  for (const [id, { current, target }] of badgeCounts(p)) if (target > 0 && current >= target) earned.add(id);
  return earned;
}

/**
 * Every badge in catalogue order with how far the learner is ("12 / 50"). A badge
 * in `earned` stays earned and reads as full, even if the count behind it has
 * since dropped, as a broken streak's does.
 */
export function getBadgeProgress(p: ProgressSnapshot, earned: Set<string>): BadgeProgress[] {
  const counts = badgeCounts(p);
  return ALL_BADGES.map((def) => {
    const { current, target } = counts.get(def.id) ?? { current: 0, target: 0 };
    const done = earned.has(def.id);
    return { def, earned: done, current: done ? target : Math.min(current, target), target };
  });
}
