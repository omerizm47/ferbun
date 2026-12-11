import { create, StoreApi } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { UserProgress, VocabMastery, VocabWord } from '../data/types';
import { TrackId, getTrack } from '../data/tracks';
import {
  InactiveTracks,
  PROGRESS_BACKUP_KEY,
  PROGRESS_SCHEMA_VERSION,
  PROGRESS_STORAGE_KEY,
  PersistedProgress,
  TRACK_IDS,
  TrackProgress,
  composeTracks,
  emptyTrackProgress,
  migrateProgress,
  readTrackProgress,
} from './progressMigration';
import { XP_PER_LEVEL, STREAK_LEVELS, XP_PER_LESSON, XP_PER_PERFECT_LESSON } from '../theme';
import { computeBadges, ProgressSnapshot, TrackSnapshot } from '../utils/badges';
import { calendarDaysSince, dayKey } from '../utils/dates';
import { normalizeAnswer } from '../utils/answers';

export type StreakLevel = typeof STREAK_LEVELS[keyof typeof STREAK_LEVELS];

export const STORAGE_KEY = PROGRESS_STORAGE_KEY;
export const RAPID_FIRE_HIGHSCORE_KEY = '@ferbun_rapid_fire_highscore';

/** XP for finishing a story whose comprehension quiz was passed (first time only). */
export const STORY_XP = 15;

/** Spaced-repetition intervals in days, indexed by mastery level 0 to 5. */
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

export type ActivityResult = LessonResult;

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
 * Used for the "Zayıf Kelimeler / Weak Words" flashcard mode that surfaces
 * cards the learner has seen but not yet consolidated, giving them a targeted
 * review without waiting for the SRS timer to fire.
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

const vocabIndexByCorpus = new WeakMap<VocabWord[], Map<string, string[]>>();
/** Vocab ids for a headword in a track's corpus (homonyms such as roj "day"/"sun" map to several). Defaults to Kurmanji. */
export function vocabIdsForKurdish(ku: string, words: VocabWord[] = getTrack('kmr').content.vocabulary): string[] {
  let index = vocabIndexByCorpus.get(words);
  if (!index) {
    index = new Map();
    for (const v of words) {
      const key = normalizeAnswer(v.wordKu);
      const list = index.get(key) ?? [];
      list.push(v.id);
      index.set(key, list);
    }
    vocabIndexByCorpus.set(words, index);
  }
  return index.get(normalizeAnswer(ku)) ?? [];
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

  // Progress. The three flat maps always hold the *active* track, so every
  // reader of them keeps working untouched; the other tracks sit parked in
  // inactiveTracks until setActiveTrack swaps them in.
  lessonProgress: Record<string, UserProgress>;
  vocabMastery: Record<string, VocabMastery>;
  completedStories: Record<string, boolean>;
  activeTrack: TrackId;
  inactiveTracks: InactiveTracks;
  /** False until loadFromStorage has finished. Saving before it does would stamp the v2 marker over live v1 data. */
  hydrated: boolean;

  // Actions
  setDisplayName: (name: string) => void;
  setActiveTrack: (next: TrackId) => void;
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

/** The fields a badge snapshot is derived from, so a screen can pass the same subset. */
export type SnapshotSource = Pick<
  ProgressState,
  | 'lessonProgress'
  | 'vocabMastery'
  | 'completedStories'
  | 'streakCount'
  | 'maxComboEver'
  | 'activeTrack'
  | 'inactiveTracks'
>;

/**
 * One snapshot entry per track: the active track from the live flat maps, every
 * other from inactiveTracks, each with the totals of its own corpus. A badge is
 * then never measured against a denominator that belongs to another track.
 */
export function buildSnapshot(state: SnapshotSource): ProgressSnapshot {
  const entry = (id: TrackId, progress: TrackProgress): TrackSnapshot => {
    const content = getTrack(id).content;
    return {
      lessonProgress: progress.lessonProgress,
      vocabMastery: progress.vocabMastery,
      completedStories: progress.completedStories,
      totalLessons: content.getTotalLessons(),
      totalStories: content.stories.length,
    };
  };

  const tracks: TrackSnapshot[] = [
    entry(state.activeTrack, {
      lessonProgress: state.lessonProgress,
      vocabMastery: state.vocabMastery,
      completedStories: state.completedStories,
    }),
  ];
  for (const id of TRACK_IDS) {
    if (id === state.activeTrack) continue;
    tracks.push(entry(id, readTrackProgress(state.inactiveTracks, id) ?? emptyTrackProgress()));
  }

  return { tracks, streakCount: state.streakCount, maxComboEver: state.maxComboEver };
}

/** Earned badges to display: everything ever earned plus anything earned right now. */
export function earnedBadgeSet(s: SnapshotSource & { earnedBadgeIds: string[] }): Set<string> {
  const earned = new Set(s.earnedBadgeIds);
  for (const id of computeBadges(buildSnapshot(s))) earned.add(id);
  return earned;
}

type ProgressData = Pick<
  ProgressState,
  | 'displayName' | 'avatarIcon' | 'avatarColor' | 'totalXp' | 'currentLevel' | 'streakCount'
  | 'lastActiveDate' | 'dailyXp' | 'dailyXpDate' | 'maxComboEver' | 'earnedBadgeIds'
  | 'lessonProgress' | 'vocabMastery' | 'completedStories' | 'activeTrack' | 'inactiveTracks'
>;

const initialData = (): ProgressData => ({
  displayName: '',
  avatarIcon: 'sunny',
  avatarColor: '#E85D00',
  totalXp: 0,
  currentLevel: 1,
  maxComboEver: 0,
  streakCount: 0,
  lastActiveDate: null,
  dailyXp: 0,
  dailyXpDate: null,
  earnedBadgeIds: [],
  lessonProgress: {},
  vocabMastery: {},
  completedStories: {},
  activeTrack: 'kmr',
  inactiveTracks: {},
});

type GetState = () => ProgressState;
type SetState = StoreApi<ProgressState>['setState'];

/** Record newly earned badges permanently and return their ids (for celebrations). */
function awardBadges(get: GetState, set: SetState): string[] {
  const s = get();
  const have = new Set(s.earnedBadgeIds);
  const fresh = Array.from(computeBadges(buildSnapshot(s))).filter((id) => !have.has(id));
  if (fresh.length > 0) set({ earnedBadgeIds: [...s.earnedBadgeIds, ...fresh] });
  return fresh;
}

/** Add XP to the total and today's tally; returns the level-up info. */
function addXp(get: GetState, set: SetState, xp: number): { leveledUp: boolean; newLevel: number } {
  const s = get();
  const prevLevel = s.currentLevel;
  if (xp <= 0) return { leveledUp: false, newLevel: prevLevel };
  const totalXp = s.totalXp + xp;
  const newLevel = levelForXp(totalXp);
  set({ totalXp, currentLevel: newLevel, ...addDailyXp(s, xp) });
  return { leveledUp: newLevel > prevLevel, newLevel };
}

/** Count today toward the streak; returns a newly reached tier, if any. */
function touchStreak(get: GetState, set: SetState): StreakLevel | null {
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
}

export const useProgressStore = create<ProgressState>((set, get) => ({
  ...initialData(),
  hydrated: false,

  setDisplayName: (name: string) => {
    set({ displayName: name });
    get().saveToStorage();
  },

  setActiveTrack: (next: TrackId) => {
    const state = get();
    if (state.activeTrack === next) return;

    const parked: InactiveTracks = {
      ...state.inactiveTracks,
      [state.activeTrack]: {
        lessonProgress: state.lessonProgress,
        vocabMastery: state.vocabMastery,
        completedStories: state.completedStories,
      },
    };
    const incoming = readTrackProgress(parked, next) ?? emptyTrackProgress();
    delete parked[next];

    set({
      activeTrack: next,
      inactiveTracks: parked,
      lessonProgress: incoming.lessonProgress,
      vocabMastery: incoming.vocabMastery,
      completedStories: incoming.completedStories,
    });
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
      const words = getTrack(state.activeTrack).content.vocabulary;
      const idsFor = (ku: string) => vocabIdsForKurdish(ku, words);
      const missed = new Set(vocab.missed.flatMap(idsFor));
      const mastery = { ...get().vocabMastery };
      let changed = false;
      for (const id of new Set([...vocab.taught.flatMap(idsFor), ...missed])) {
        const current = mastery[id];
        if (missed.has(id)) {
          // A new word missed here starts at 0; a word already in the deck
          // steps down one level and is due again now: one slip in a lesson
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

    const { leveledUp, newLevel } = addXp(get, set, xpAwarded);
    const streakMilestone = touchStreak(get, set);
    const newBadgeIds = awardBadges(get, set);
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
    touchStreak(get, set);
    get().saveToStorage();
  },

  completeVocabReview: (xp: number) => {
    const xpAwarded = Math.max(0, Math.round(xp));
    const { leveledUp, newLevel } = addXp(get, set, xpAwarded);
    const streakMilestone = touchStreak(get, set);
    const newBadgeIds = awardBadges(get, set);
    get().saveToStorage();
    return { leveledUp, newLevel, streakMilestone, newBadgeIds, xpAwarded };
  },

  recordPractice: () => {
    const streakMilestone = touchStreak(get, set);
    const newBadgeIds = awardBadges(get, set);
    get().saveToStorage();
    return { leveledUp: false, newLevel: get().currentLevel, streakMilestone, newBadgeIds, xpAwarded: 0 };
  },

  recordRapidFire: (maxCombo: number) => {
    if (maxCombo > (get().maxComboEver || 0)) set({ maxComboEver: maxCombo });
    const newBadgeIds = awardBadges(get, set);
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
    const { leveledUp, newLevel } = addXp(get, set, xpAwarded);
    const streakMilestone = touchStreak(get, set);
    const newBadgeIds = awardBadges(get, set);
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
    set(initialData());
    try {
      // The v1 backup goes too: the user asked to erase their progress,
      // and a shadow copy on disk would come back at the next migration.
      await AsyncStorage.multiRemove([PROGRESS_STORAGE_KEY, PROGRESS_BACKUP_KEY, RAPID_FIRE_HIGHSCORE_KEY]);
    } catch (e) {
      console.error('Failed to reset progress:', e);
    }
  },

  loadFromStorage: async () => {
    let loaded: PersistedProgress | null = null;
    let migrated = false;
    try {
      const raw = await AsyncStorage.getItem(PROGRESS_STORAGE_KEY);
      const outcome = migrateProgress(raw);
      loaded = outcome.value;
      migrated = outcome.migrated;

      if (migrated && typeof raw === 'string') {
        // The v1 string is the only way back if the user rolls back to an older
        // build, so it is written before the new payload and only ever once.
        const existingBackup = await AsyncStorage.getItem(PROGRESS_BACKUP_KEY);
        if (existingBackup === null) {
          await AsyncStorage.setItem(PROGRESS_BACKUP_KEY, raw);
        }
        await AsyncStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(outcome.value));
      }
    } catch (e) {
      console.error('Failed to load progress:', e);
    } finally {
      if (loaded) {
        const active = loaded.tracks[loaded.activeTrack];
        const inactiveTracks: InactiveTracks = {};
        for (const id of TRACK_IDS) {
          if (id !== loaded.activeTrack) inactiveTracks[id] = loaded.tracks[id];
        }
        set({
          displayName: loaded.displayName,
          avatarIcon: loaded.avatarIcon,
          avatarColor: loaded.avatarColor,
          totalXp: loaded.totalXp,
          // Derive level from XP so a stored level can never drift out of sync.
          currentLevel: Math.floor(loaded.totalXp / XP_PER_LEVEL) + 1,
          streakCount: loaded.streakCount,
          lastActiveDate: loaded.lastActiveDate,
          dailyXp: loaded.dailyXp,
          dailyXpDate: loaded.dailyXpDate,
          maxComboEver: loaded.maxComboEver,
          activeTrack: loaded.activeTrack,
          inactiveTracks,
          lessonProgress: active.lessonProgress,
          vocabMastery: active.vocabMastery,
          completedStories: active.completedStories,
          earnedBadgeIds: loaded.earnedBadgeIds ?? [],
          hydrated: true,
        });
        // Older saves did not store badges: adopt what is earned right now,
        // silently (no celebration for badges the learner already had).
        if (!loaded.earnedBadgeIds) set({ earnedBadgeIds: Array.from(computeBadges(buildSnapshot(get()))) });
        if (__DEV__) {
          const kmr = loaded.tracks.kmr;
          console.log(
            `[Fêrbûn Progress] v1→v2 migration ${migrated ? 'ran' : 'not needed'}; kmr carries ` +
              `${Object.keys(kmr.lessonProgress).length} lessons, ` +
              `${Object.keys(kmr.vocabMastery).length} vocab entries, ` +
              `${Object.keys(kmr.completedStories).length} stories; active track ${loaded.activeTrack}`,
          );
        }
      } else {
        set({ hydrated: true });
      }
    }
  },

  saveToStorage: async () => {
    const state = get();
    // The one window where a write could stamp schemaVersion 2 over live v1
    // data and skip the migration for good.
    if (!state.hydrated) return;
    try {
      const payload: PersistedProgress = {
        schemaVersion: PROGRESS_SCHEMA_VERSION,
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
        activeTrack: state.activeTrack,
        tracks: composeTracks(
          state.activeTrack,
          {
            lessonProgress: state.lessonProgress,
            vocabMastery: state.vocabMastery,
            completedStories: state.completedStories,
          },
          state.inactiveTracks,
        ),
      };
      await AsyncStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(payload));
    } catch (e) {
      console.error('Failed to save progress:', e);
    }
  },
}));
