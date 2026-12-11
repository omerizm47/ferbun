import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { UserProgress, VocabMastery } from '../data/types';
import { XP_PER_LEVEL, STREAK_LEVELS, XP_PER_LESSON, XP_PER_PERFECT_LESSON } from '../theme';
import { computeBadges, ProgressSnapshot } from '../utils/badges';
import { stories } from '../data/stories';
import { getTotalLessons } from '../data/courses';
import { vocabulary } from '../data/vocabulary';
import { calendarDaysSince, dayKey } from '../utils/dates';
import { normalizeAnswer } from '../utils/answers';

export type StreakLevel = typeof STREAK_LEVELS[keyof typeof STREAK_LEVELS];

export const STORAGE_KEY = '@ferbun_progress';
export const RAPID_FIRE_HIGHSCORE_KEY = '@ferbun_rapid_fire_highscore';

/** XP for finishing a story whose comprehension quiz was passed (first time only). */
export const STORY_XP = 15;

/** Spaced-repetition intervals in days, indexed by mastery level 0–5. */
export const SRS_INTERVAL_DAYS = [0, 1, 3, 7, 14, 30];

/** What changed as a result of completing a lesson — drives the reward overlay. */
export interface LessonResult {
  leveledUp: boolean;
  newLevel: number;
  streakMilestone: StreakLevel | null;
  newBadgeIds: string[];
  /** XP actually added to the learner's total (0 when a replay did not improve). */
  xpAwarded: number;
}

export interface ActivityResult {
  leveledUp: boolean;
  newLevel: number;
  streakMilestone: StreakLevel | null;
  newBadgeIds: string[];
  xpAwarded: number;
}

/** Streak tier for a given consecutive-day count (pure, no store read). */
export function streakLevelFor(streak: number): StreakLevel {
  if (streak >= STREAK_LEVELS.NEWROZ.min) return STREAK_LEVELS.NEWROZ;
  if (streak >= STREAK_LEVELS.BONFIRE.min) return STREAK_LEVELS.BONFIRE;
  if (streak >= STREAK_LEVELS.CAMPFIRE.min) return STREAK_LEVELS.CAMPFIRE;
  if (streak >= STREAK_LEVELS.SPARK.min) return STREAK_LEVELS.SPARK;
  return STREAK_LEVELS.CANDLE;
}

export const levelForXp = (xp: number) => Math.floor(xp / XP_PER_LEVEL) + 1;

/**
 * Vocab ids whose spaced-repetition review is due now (most overdue first).
 * Pure so screens can derive a live "due" count straight from `vocabMastery`,
 * and so the review queue can be snapshotted once at the start of a session.
 */
export function selectDueVocabIds(
  vocabMastery: Record<string, VocabMastery>,
  now: number = Date.now(),
): string[] {
  return Object.values(vocabMastery)
    .filter((m) => m.nextReviewAt != null && new Date(m.nextReviewAt).getTime() <= now)
    .sort((a, b) => new Date(a.nextReviewAt!).getTime() - new Date(b.nextReviewAt!).getTime())
    .map((m) => m.vocabId);
}

/**
 * Vocab ids that the learner struggles with most — masteryLevel 0 or 1.
 * Used for the "Weak words" flashcard mode that surfaces cards the learner has
 * seen but not yet consolidated, without waiting for the SRS timer.
 */
export function selectWeakVocabIds(
  vocabMastery: Record<string, VocabMastery>,
): string[] {
  return Object.values(vocabMastery)
    .filter((m) => m.masteryLevel <= 1)
    .sort((a, b) => a.masteryLevel - b.masteryLevel)
    .map((m) => m.vocabId);
}

/**
 * XP earned *today*. Returns 0 when the stored daily tally belongs to an earlier
 * day, so the daily-goal ring resets at midnight without needing a timer.
 */
export function selectDailyXp(
  s: { dailyXp: number; dailyXpDate: string | null },
  today: string = dayKey(),
): number {
  return s.dailyXpDate === today ? s.dailyXp : 0;
}

/**
 * Pure next-state for a spaced-repetition answer.
 * - A new card enters the deck (level 1 if known, 0 if not).
 * - A card answered before it is due keeps its level and schedule: cramming the
 *   same deck five times in a minute must not "master" it for a month.
 * - A due card that is known moves up one box.
 * - A forgotten card drops back to level 0 and is due again immediately.
 * `counted` is true when the answer was a real review (new or due card).
 */
export function nextVocabMastery(
  vocabId: string,
  existing: VocabMastery | undefined,
  correct: boolean,
  now: Date = new Date(),
): { mastery: VocabMastery; counted: boolean } {
  const nowIso = now.toISOString();
  const scheduleAt = (level: number) => {
    const d = new Date(now.getTime());
    d.setDate(d.getDate() + SRS_INTERVAL_DAYS[level]);
    return d.toISOString();
  };

  if (!correct) {
    return {
      mastery: { vocabId, masteryLevel: 0, nextReviewAt: nowIso, lastReviewedAt: nowIso },
      counted: true,
    };
  }
  if (!existing) {
    return {
      mastery: { vocabId, masteryLevel: 1, nextReviewAt: scheduleAt(1), lastReviewedAt: nowIso },
      counted: true,
    };
  }
  const due = !existing.nextReviewAt || new Date(existing.nextReviewAt).getTime() <= now.getTime();
  if (!due) {
    return { mastery: { ...existing, lastReviewedAt: nowIso }, counted: false };
  }
  const level = Math.min(5, Math.max(0, existing.masteryLevel) + 1);
  return {
    mastery: { vocabId, masteryLevel: level, nextReviewAt: scheduleAt(level), lastReviewedAt: nowIso },
    counted: true,
  };
}

/** Normalised Kurmanji headword → vocab ids (homonyms such as roj "day"/"sun" map to several). */
let vocabIndex: Map<string, string[]> | null = null;
export function vocabIdsForKurdish(ku: string): string[] {
  if (!vocabIndex) {
    vocabIndex = new Map();
    for (const v of vocabulary) {
      const key = normalizeAnswer(v.wordKu);
      const list = vocabIndex.get(key) ?? [];
      list.push(v.id);
      vocabIndex.set(key, list);
    }
  }
  return vocabIndex.get(normalizeAnswer(ku)) ?? [];
}

/**
 * Daily-goal tally after earning `xp` now. If the stored tally belongs to a day
 * that is in the *future* (device clock moved backwards), it is left untouched
 * rather than overwritten.
 */
function addDailyXp(
  s: { dailyXp: number; dailyXpDate: string | null },
  xp: number,
  now: Date = new Date(),
): { dailyXp: number; dailyXpDate: string | null } {
  const today = dayKey(now);
  if (s.dailyXpDate === today) return { dailyXp: s.dailyXp + xp, dailyXpDate: today };
  const days = calendarDaysSince(s.dailyXpDate, now);
  if (days !== null && days < 0) return { dailyXp: s.dailyXp, dailyXpDate: s.dailyXpDate };
  return { dailyXp: xp, dailyXpDate: today };
}

/**
 * Streak after an activity now. Same calendar day → unchanged; the day after
 * the last active day → +1; any later day → restarts at 1. A last-active day in
 * the future (clock moved backwards) leaves everything untouched.
 */
export function nextStreak(
  streakCount: number,
  lastActiveDate: string | null,
  now: Date = new Date(),
): { streakCount: number; lastActiveDate: string | null } {
  const today = dayKey(now);
  if (lastActiveDate === today) return { streakCount, lastActiveDate };
  const days = calendarDaysSince(lastActiveDate, now);
  if (days === 0) return { streakCount, lastActiveDate: today };
  if (days !== null && days < 0) return { streakCount, lastActiveDate };
  return { streakCount: days === 1 ? streakCount + 1 : 1, lastActiveDate: today };
}

/** Streak as it should be *displayed* now: broken (0) once a full calendar day was missed. */
export function validStreak(streakCount: number, lastActiveDate: string | null, now: Date = new Date()): number {
  const days = calendarDaysSince(lastActiveDate, now);
  if (days === null) return lastActiveDate ? 0 : streakCount;
  return days > 1 ? 0 : streakCount;
}

/** XP a legacy lesson record (saved before xpEarned existed) is assumed to have earned. */
function legacyLessonXp(p: UserProgress | undefined): number {
  if (!p || !p.completed) return 0;
  if (typeof p.xpEarned === 'number') return p.xpEarned;
  return p.score >= 100 ? XP_PER_PERFECT_LESSON : XP_PER_LESSON;
}

interface ProgressState {
  // User info
  displayName: string;
  avatarIcon: string;
  avatarColor: string;
  totalXp: number;
  currentLevel: number;
  streakCount: number;
  lastActiveDate: string | null;
  // Per-day XP tally for the daily goal. dailyXp counts XP earned on dailyXpDate;
  // a new day is detected lazily via selectDailyXp (no background timer).
  dailyXp: number;
  dailyXpDate: string | null;
  maxComboEver: number;
  /** Badges once earned stay earned (a later broken streak never takes one away). */
  earnedBadgeIds: string[];
  /** True once progress has been read from storage. */
  hydrated: boolean;

  // Progress
  lessonProgress: Record<string, UserProgress>;
  vocabMastery: Record<string, VocabMastery>;
  completedStories: Record<string, boolean>;

  // Actions
  setDisplayName: (name: string) => void;
  setAvatar: (icon: string, color: string) => void;
  completeLesson: (
    lessonId: string,
    score: number,
    xp: number,
    maxCombo?: number,
    vocab?: { taught: string[]; missed: string[] },
  ) => LessonResult;
  updateVocabMastery: (vocabId: string, correct: boolean) => { counted: boolean };
  updateStreak: () => void;
  checkStreakValidity: () => void;
  incrementStreak: () => void;
  completeVocabReview: (xp: number) => ActivityResult;
  recordRapidFire: (maxCombo: number) => { newBadgeIds: string[] };
  /** Practice that earns no XP (e.g. a failed story quiz) still counts for the streak. */
  recordPractice: () => ActivityResult;
  isLessonCompleted: (lessonId: string) => boolean;
  getLessonScore: (lessonId: string) => number;
  markStoryComplete: (storyId: string) => ActivityResult;
  isStoryComplete: (storyId: string) => boolean;
  getStreakLevel: () => StreakLevel;
  getDueVocabIds: () => string[];
  resetProgress: () => Promise<void>;
  loadFromStorage: () => Promise<void>;
  saveToStorage: () => Promise<void>;
}

type ProgressData = Pick<
  ProgressState,
  | 'displayName' | 'avatarIcon' | 'avatarColor' | 'totalXp' | 'currentLevel' | 'streakCount'
  | 'lastActiveDate' | 'dailyXp' | 'dailyXpDate' | 'maxComboEver' | 'earnedBadgeIds'
  | 'lessonProgress' | 'vocabMastery' | 'completedStories'
>;

const INITIAL_DATA: ProgressData = {
  displayName: '',
  avatarIcon: 'sunny',
  avatarColor: '#E85D00',
  totalXp: 0,
  currentLevel: 1,
  streakCount: 0,
  lastActiveDate: null,
  dailyXp: 0,
  dailyXpDate: null,
  maxComboEver: 0,
  earnedBadgeIds: [],
  lessonProgress: {},
  vocabMastery: {},
  completedStories: {},
};

export function snapshotOf(s: Pick<ProgressData, 'lessonProgress' | 'vocabMastery' | 'streakCount' | 'completedStories' | 'maxComboEver'>): ProgressSnapshot {
  return {
    lessonProgress: s.lessonProgress,
    vocabMastery: s.vocabMastery,
    streakCount: s.streakCount,
    completedStories: s.completedStories,
    maxComboEver: s.maxComboEver,
    totalLessons: getTotalLessons(),
    totalStories: stories.length,
  };
}

/** Earned badges to display: everything ever earned plus anything earned right now. */
export function earnedBadgeSet(s: ProgressData): Set<string> {
  const set = new Set(s.earnedBadgeIds);
  for (const id of computeBadges(snapshotOf(s))) set.add(id);
  return set;
}

export const useProgressStore = create<ProgressState>((set, get) => {
  /** Record newly earned badges permanently and return their ids (for celebrations). */
  const awardBadges = (): string[] => {
    const s = get();
    const have = new Set(s.earnedBadgeIds);
    const fresh = Array.from(computeBadges(snapshotOf(s))).filter((id) => !have.has(id));
    if (fresh.length > 0) set({ earnedBadgeIds: [...s.earnedBadgeIds, ...fresh] });
    return fresh;
  };

  /** Add XP to the total and today's tally; returns the level-up info. */
  const addXp = (xp: number): { leveledUp: boolean; newLevel: number } => {
    const s = get();
    const prevLevel = s.currentLevel;
    if (xp <= 0) return { leveledUp: false, newLevel: prevLevel };
    const totalXp = s.totalXp + xp;
    const newLevel = levelForXp(totalXp);
    set({ totalXp, currentLevel: newLevel, ...addDailyXp(s, xp) });
    return { leveledUp: newLevel > prevLevel, newLevel };
  };

  /** Count today toward the streak; returns a newly reached tier, if any. */
  const touchStreak = (): StreakLevel | null => {
    const s = get();
    const prev = validStreak(s.streakCount, s.lastActiveDate);
    const next = nextStreak(prev, s.lastActiveDate);
    set(next);
    if (next.streakCount > prev) {
      const before = streakLevelFor(prev);
      const after = streakLevelFor(next.streakCount);
      if (after.label !== before.label) return after;
    }
    return null;
  };

  return {
    ...INITIAL_DATA,
    hydrated: false,

    setDisplayName: (name: string) => {
      set({ displayName: name });
      get().saveToStorage();
    },

    setAvatar: (icon: string, color: string) => {
      set({ avatarIcon: icon, avatarColor: color });
      get().saveToStorage();
    },

    completeLesson: (lessonId, score, xp, maxCombo, vocab) => {
      const state = get();
      const existing = state.lessonProgress[lessonId];
      const prevBestXp = legacyLessonXp(existing);
      const xpAwarded = Math.max(0, Math.round(xp) - prevBestXp);
      const bestScore = Math.max(existing?.completed ? existing.score : 0, score);
      const improved = !existing?.completed || score > existing.score || xpAwarded > 0;

      set({
        maxComboEver: Math.max(state.maxComboEver || 0, maxCombo || 0),
        lessonProgress: improved
          ? {
              ...state.lessonProgress,
              [lessonId]: {
                lessonId,
                completed: true,
                score: bestScore,
                completedAt: new Date().toISOString(),
                xpEarned: prevBestXp + xpAwarded,
              },
            }
          : state.lessonProgress,
      });

      // Words met in the lesson join the spaced-repetition deck, so what is
      // learned in lessons is reviewed later. Words already in the deck keep
      // their schedule unless the learner got them wrong here.
      if (vocab) {
        const now = new Date();
        const missed = new Set(vocab.missed.flatMap(vocabIdsForKurdish));
        const mastery = { ...get().vocabMastery };
        let changed = false;
        for (const id of new Set([...vocab.taught.flatMap(vocabIdsForKurdish), ...missed])) {
          const current = mastery[id];
          if (missed.has(id)) {
            // A new word missed here starts at 0; a word already in the deck
            // steps down one level and is due again now — one slip in a lesson
            // should not wipe out weeks of spaced repetition.
            mastery[id] = current
              ? { ...current, masteryLevel: Math.max(0, current.masteryLevel - 1), nextReviewAt: now.toISOString() }
              : nextVocabMastery(id, undefined, false, now).mastery;
            changed = true;
          } else if (!current) {
            mastery[id] = nextVocabMastery(id, undefined, true, now).mastery;
            changed = true;
          }
        }
        if (changed) set({ vocabMastery: mastery });
      }

      const { leveledUp, newLevel } = addXp(xpAwarded);
      const streakMilestone = touchStreak();
      const newBadgeIds = awardBadges();
      get().saveToStorage();
      return { leveledUp, newLevel, streakMilestone, newBadgeIds, xpAwarded };
    },

    updateVocabMastery: (vocabId: string, correct: boolean) => {
      const state = get();
      const { mastery, counted } = nextVocabMastery(vocabId, state.vocabMastery[vocabId], correct);
      set({ vocabMastery: { ...state.vocabMastery, [vocabId]: mastery } });
      get().saveToStorage();
      return { counted };
    },

    updateStreak: () => {
      get().incrementStreak();
    },

    checkStreakValidity: () => {
      const s = get();
      const valid = validStreak(s.streakCount, s.lastActiveDate);
      if (valid !== s.streakCount) {
        set({ streakCount: valid });
        get().saveToStorage();
      }
    },

    incrementStreak: () => {
      touchStreak();
      get().saveToStorage();
    },

    completeVocabReview: (xp: number) => {
      const { leveledUp, newLevel } = addXp(Math.max(0, Math.round(xp)));
      const streakMilestone = touchStreak();
      const newBadgeIds = awardBadges();
      get().saveToStorage();
      return { leveledUp, newLevel, streakMilestone, newBadgeIds, xpAwarded: Math.max(0, Math.round(xp)) };
    },

    recordPractice: () => {
      const s = get();
      const streakMilestone = touchStreak();
      const newBadgeIds = awardBadges();
      get().saveToStorage();
      return { leveledUp: false, newLevel: s.currentLevel, streakMilestone, newBadgeIds, xpAwarded: 0 };
    },

    recordRapidFire: (maxCombo: number) => {
      const s = get();
      if (maxCombo > (s.maxComboEver || 0)) set({ maxComboEver: maxCombo });
      const newBadgeIds = awardBadges();
      get().saveToStorage();
      return { newBadgeIds };
    },

    isLessonCompleted: (lessonId: string) => {
      return get().lessonProgress[lessonId]?.completed ?? false;
    },

    getLessonScore: (lessonId: string) => {
      return get().lessonProgress[lessonId]?.score ?? 0;
    },

    markStoryComplete: (storyId: string) => {
      const alreadyDone = !!get().completedStories[storyId];
      if (!alreadyDone) {
        set({ completedStories: { ...get().completedStories, [storyId]: true } });
      }
      const xpAwarded = alreadyDone ? 0 : STORY_XP;
      const { leveledUp, newLevel } = addXp(xpAwarded);
      const streakMilestone = touchStreak();
      const newBadgeIds = awardBadges();
      get().saveToStorage();
      return { leveledUp, newLevel, streakMilestone, newBadgeIds, xpAwarded };
    },

    isStoryComplete: (storyId: string) => {
      return get().completedStories[storyId] ?? false;
    },

    getStreakLevel: () => {
      return streakLevelFor(get().streakCount);
    },

    getDueVocabIds: () => selectDueVocabIds(get().vocabMastery),

    resetProgress: async () => {
      set({ ...INITIAL_DATA });
      try {
        await AsyncStorage.multiRemove([STORAGE_KEY, RAPID_FIRE_HIGHSCORE_KEY]);
      } catch (e) {
        console.error('Failed to reset progress:', e);
      }
    },

    loadFromStorage: async () => {
      try {
        const data = await AsyncStorage.getItem(STORAGE_KEY);
        if (data) {
          let parsed: any = null;
          try {
            parsed = JSON.parse(data);
          } catch (parseError) {
            console.warn('[Fêrbûn Progress] Stored JSON progress data was corrupted, loading safe default state.', parseError);
          }

          if (parsed && typeof parsed === 'object') {
            const totalXp = typeof parsed.totalXp === 'number' && parsed.totalXp > 0 ? parsed.totalXp : 0;
            const loaded: ProgressData = {
              displayName: typeof parsed.displayName === 'string' ? parsed.displayName : '',
              avatarIcon: parsed.avatarIcon || 'sunny',
              avatarColor: parsed.avatarColor || '#E85D00',
              totalXp,
              // Derive level from XP so a stored level can never drift out of sync.
              currentLevel: levelForXp(totalXp),
              streakCount: typeof parsed.streakCount === 'number' ? parsed.streakCount : 0,
              lastActiveDate: parsed.lastActiveDate || null,
              dailyXp: typeof parsed.dailyXp === 'number' ? parsed.dailyXp : 0,
              dailyXpDate: parsed.dailyXpDate || null,
              lessonProgress: parsed.lessonProgress && typeof parsed.lessonProgress === 'object' ? parsed.lessonProgress : {},
              vocabMastery: parsed.vocabMastery && typeof parsed.vocabMastery === 'object' ? parsed.vocabMastery : {},
              completedStories: parsed.completedStories && typeof parsed.completedStories === 'object' ? parsed.completedStories : {},
              maxComboEver: typeof parsed.maxComboEver === 'number' ? parsed.maxComboEver : 0,
              earnedBadgeIds: [],
            };
            // Older saves did not store badges: adopt what is earned right now,
            // silently (no celebration for badges the learner already had).
            loaded.earnedBadgeIds = Array.isArray(parsed.earnedBadgeIds)
              ? parsed.earnedBadgeIds.filter((id: unknown) => typeof id === 'string')
              : Array.from(computeBadges(snapshotOf(loaded)));
            set(loaded);
          }
        }
      } catch (e) {
        console.error('Failed to load progress:', e);
      } finally {
        set({ hydrated: true });
      }
    },

    saveToStorage: async () => {
      // Never write before the saved progress was read: an early write would
      // replace the learner's real progress with the empty initial state.
      if (!get().hydrated) return;
      try {
        const state = get();
        const data: ProgressData = {
          displayName: state.displayName,
          avatarIcon: state.avatarIcon,
          avatarColor: state.avatarColor,
          totalXp: state.totalXp,
          currentLevel: state.currentLevel,
          streakCount: state.streakCount,
          lastActiveDate: state.lastActiveDate,
          dailyXp: state.dailyXp,
          dailyXpDate: state.dailyXpDate,
          maxComboEver: state.maxComboEver,
          earnedBadgeIds: state.earnedBadgeIds,
          lessonProgress: state.lessonProgress,
          vocabMastery: state.vocabMastery,
          completedStories: state.completedStories,
        };
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      } catch (e) {
        console.error('Failed to save progress:', e);
      }
    },
  };
});
