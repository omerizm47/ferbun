import { create, StoreApi } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { VocabWord } from '../data/types';
import { TrackId, getTrack } from '../data/tracks';
import {
  InactiveTracks,
  LessonDraft,
  LessonRecord,
  PROGRESS_BACKUP_KEY,
  PROGRESS_DAMAGED_KEY,
  PROGRESS_SCHEMA_VERSION,
  PROGRESS_STORAGE_KEY,
  PersistedProgress,
  TRACK_IDS,
  TrackProgress,
  WordRecord,
  composeTracks,
  emptyTrackProgress,
  migrateProgress,
  readTrackProgress,
} from './progressMigration';
import { ImportFailure, parseProgressFile, serializeProgress } from './progressTransfer';
import { readStored } from './storage';
import { StreakBefore, StreakRecord, StreakStatus, nextStreak, streakStatus, validStreak } from './streak';
import {
  RAPID_FIRE_MIN_RIGHT,
  STREAK_LEVELS,
  XP_PER_LESSON,
  XP_PER_LESSON_REPLAY,
  XP_PER_LEVEL,
  XP_PER_PERFECT_LESSON,
  XP_PER_RAPID_FIRE,
  XP_PER_REVIEWED_WORD,
} from '../theme';
import { computeBadges, isStoryCollection, ProgressSnapshot, TrackSnapshot } from '../utils/badges';
import { calendarDaysSince, dayKey, startOfTomorrow } from '../utils/dates';
import { normalizeAnswer } from '../utils/answers';
import { comboBonusXp, maxLessonXp } from '../utils/lessonScoring';
import { glossSenses } from '../utils/rapidFire';
import { isPassed } from '../utils/unlock';

export type StreakLevel = typeof STREAK_LEVELS[keyof typeof STREAK_LEVELS];

export const STORAGE_KEY = PROGRESS_STORAGE_KEY;
/** Where the Word Marathon record was kept while Kurmanji was the only track. Read, never written. */
export const RAPID_FIRE_HIGHSCORE_KEY = '@ferbun_rapid_fire_highscore';

/** XP for finishing a story whose comprehension quiz was passed (first time only). */
export const STORY_XP = 15;

/** Spaced-repetition intervals in days, indexed by mastery level 0 to 5. */
export const SRS_INTERVAL_DAYS = [0, 1, 3, 7, 14, 30];
const LONGEST_INTERVAL_DAYS = Math.max(...SRS_INTERVAL_DAYS);

/** What changed as a result of an activity: drives the reward overlay. */
export interface ActivityResult {
  leveledUp: boolean;
  newLevel: number;
  streakMilestone: StreakLevel | null;
  /** Yesterday was missed and forgiven, and this activity carried the streak across it. */
  streakForgiven: boolean;
  newBadgeIds: string[];
  /** XP actually added to the learner's total. */
  xpAwarded: number;
}

export interface LessonResult extends ActivityResult {
  /** The part of xpAwarded that is the combo bonus. 0 on a replay, which pays differences and practice XP. */
  comboBonus: number;
  /** What a better run of this lesson could still add. 0 once the best score has paid all there is. */
  xpLeft: number;
}

export interface ReviewResult extends ActivityResult {
  /** Words that were new or due and earned XP in this session. */
  reviewed: number;
}

export interface StoryResult extends ActivityResult {
  /** The best result from before this one, in percent. Null when there is none on record. */
  bestBefore: number | null;
}

export interface RapidFireResult extends ActivityResult {
  /** Enough right answers for the round to count as practice. */
  counted: boolean;
  /** Best score on this track, this round included. */
  best: number;
  isNewBest: boolean;
}

/** A word as a lesson shows it. The gloss tells homonyms apart (roj "sun" and roj "day"). */
export type TaughtWord = string | { ku: string; gloss?: string };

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
 * A review falls due on a day, not at a minute: a word learnt at 20:30 is ready
 * the next morning, when the streak and the daily goal have started over too.
 * A date beyond the longest interval was written under a wrong clock, and the
 * word would be gone until then, so it is due as well.
 */
function isDue(m: WordRecord, now: Date): boolean {
  if (!m.nextReviewAt) return true;
  const next = new Date(m.nextReviewAt);
  return next < startOfTomorrow(now) || (calendarDaysSince(dayKey(next), now) ?? 0) < -LONGEST_INTERVAL_DAYS - 1;
}

/**
 * Vocab ids whose spaced-repetition review is due today (most overdue first).
 * Pure so screens can derive a live "due" count straight from `vocabMastery`,
 * and so the review queue can be snapshotted once at the start of a session.
 */
export function selectDueVocabIds(
  vocabMastery: Record<string, WordRecord>,
  now: number = Date.now(),
): string[] {
  const today = new Date(now);
  return Object.values(vocabMastery)
    .filter((m) => m.nextReviewAt != null && isDue(m, today))
    .sort((a, b) => new Date(a.nextReviewAt!).getTime() - new Date(b.nextReviewAt!).getTime())
    .map((m) => m.vocabId);
}

/**
 * Missed and not known again since. Saves from before misses were dated only have
 * level 0 to go by; a word at level 0 that was never reviewed was added by hand.
 */
const isWeak = (m: WordRecord) =>
  m.missedAt !== undefined || (m.masteryLevel <= 0 && m.lastReviewedAt !== undefined);

/**
 * Vocab ids the learner has missed and not yet recovered, weakest first. Used for
 * the "Zayıf Kelimeler / Weak Words" flashcard mode. A word known at first sight
 * is not on the list, and a word leaves it as soon as it is known again.
 */
export function selectWeakVocabIds(
  vocabMastery: Record<string, WordRecord>,
): string[] {
  return Object.values(vocabMastery)
    .filter(isWeak)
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
 * - A missed card moves down one box and is due again now: one slip should not
 *   wipe out weeks of spaced repetition. It falls once a day at most, and knowing
 *   it again the same day, with the answer still fresh, does not climb back.
 * - A miss that took no level (see recordRapidFire) made the card due early, so
 *   the next right answer does not raise it, on whatever day it comes.
 * `counted` is true when the answer earns review XP: a new or due card, once a
 * day. A card missed before it was due gave its day away, otherwise missing
 * words on purpose would make them payable.
 */
export function nextVocabMastery(
  vocabId: string,
  existing: WordRecord | undefined,
  correct: boolean,
  now: Date = new Date(),
): { mastery: WordRecord; counted: boolean } {
  const nowIso = now.toISOString();
  const today = dayKey(now);
  const due = !existing || isDue(existing, now);
  const counted = due && existing?.creditDay !== today;
  const missedOn = existing?.missedAt && dayKey(new Date(existing.missedAt));
  const droppedOn = existing?.droppedAt && dayKey(new Date(existing.droppedAt));
  const level = Math.max(0, existing?.masteryLevel ?? 0);

  if (!correct) {
    return {
      mastery: {
        vocabId,
        masteryLevel: droppedOn === today ? level : Math.max(0, level - 1),
        nextReviewAt: nowIso,
        lastReviewedAt: nowIso,
        missedAt: nowIso,
        droppedAt: droppedOn === today ? existing?.droppedAt : nowIso,
        creditDay: today,
      },
      counted,
    };
  }
  if (existing && !due) {
    const { missedAt: _recovered, ...rest } = existing;
    return { mastery: { ...rest, lastReviewedAt: nowIso }, counted: false };
  }
  const held = !!missedOn && (missedOn === today || missedOn !== droppedOn);
  const nextLevel = held ? Math.max(1, level) : Math.min(5, level + 1);
  const nextReview = new Date(now.getTime());
  nextReview.setDate(nextReview.getDate() + SRS_INTERVAL_DAYS[nextLevel]);
  return {
    mastery: {
      vocabId,
      masteryLevel: nextLevel,
      nextReviewAt: nextReview.toISOString(),
      lastReviewedAt: nowIso,
      // Knowing it again does not undo that it already fell today.
      ...(droppedOn === today && { droppedAt: existing?.droppedAt }),
      creditDay: today,
    },
    counted,
  };
}

const vocabIndexByCorpus = new WeakMap<VocabWord[], Map<string, VocabWord[]>>();
/**
 * Vocab ids for a headword in a track's corpus. Homonyms share a spelling (roj is
 * "day" and "sun"); with the gloss it was shown with, only the entry that means
 * that is returned, so a word the learner was not taught does not slip into the
 * deck. A gloss that fits none of them says nothing, and all are returned.
 * Defaults to Kurmanji.
 */
export function vocabIdsForKurdish(
  ku: string,
  words: VocabWord[] = getTrack('kmr').content.vocabulary,
  gloss?: string,
): string[] {
  let index = vocabIndexByCorpus.get(words);
  if (!index) {
    index = new Map();
    for (const v of words) {
      const key = normalizeAnswer(v.wordKu);
      const list = index.get(key) ?? [];
      list.push(v);
      index.set(key, list);
    }
    vocabIndexByCorpus.set(words, index);
  }
  const found = index.get(normalizeAnswer(ku)) ?? [];
  if (gloss && found.length > 1) {
    const shown = glossSenses(gloss);
    const shared = (v: VocabWord) =>
      [v.wordEn, v.wordTr ?? ''].map((g) => {
        const own = glossSenses(g);
        const common = [...own].filter((sense) => shown.has(sense)).length;
        return { some: common > 0, all: common > 0 && common === own.size && common === shown.size };
      });
    // Turkish "yemek" is both "to eat" and part of "yemek, yiyecek" (food), so the closest gloss goes first.
    const exact = found.filter((v) => shared(v).some((g) => g.all));
    const close = exact.length > 0 ? exact : found.filter((v) => shared(v).some((g) => g.some));
    if (close.length > 0) return close.map((v) => v.id);
  }
  return found.map((v) => v.id);
}

/**
 * Daily-goal tally after earning `xp` now. A tally dated tomorrow (an evening
 * flight to the west) is left untouched rather than overwritten. One dated
 * further ahead was written under a wrong clock, and waiting for that day to
 * come would freeze the goal until then, so today starts its own.
 */
function addDailyXp(
  s: { dailyXp: number; dailyXpDate: string | null },
  xp: number,
  now: Date = new Date(),
): { dailyXp: number; dailyXpDate: string | null } {
  const today = dayKey(now);
  const days = calendarDaysSince(s.dailyXpDate, now);
  if (days === 0) return { dailyXp: s.dailyXp + xp, dailyXpDate: today };
  if (days === -1) return { dailyXp: s.dailyXp, dailyXpDate: s.dailyXpDate };
  return { dailyXp: xp, dailyXpDate: today };
}

/** XP a legacy lesson record (saved before xpEarned existed) is assumed to have earned. */
function legacyLessonXp(p: LessonRecord | undefined): number {
  if (!p || !p.completed) return 0;
  if (typeof p.xpEarned === 'number') return p.xpEarned;
  return p.score >= 100 ? XP_PER_PERFECT_LESSON : XP_PER_LESSON;
}

/**
 * The most a run of this lesson can add to the learner's XP right now: what a
 * perfect run still has over the best one so far, or the practice XP of a replay
 * where that is more. 0 once the lesson has paid everything it has for today.
 */
export function lessonXpOnOffer(
  record: LessonRecord | undefined,
  exerciseCount: number,
  now: Date = new Date(),
): number {
  const practice = record?.completed && record.practisedOn !== dayKey(now) ? XP_PER_LESSON_REPLAY : 0;
  return Math.max(0, maxLessonXp(exerciseCount) - legacyLessonXp(record), practice);
}

/**
 * The deck after a lesson showed these words. New ones join it, so what is
 * learned in lessons is reviewed later. Words already in the deck keep their
 * schedule unless the learner got them wrong here.
 */
function withLessonWords(
  state: Pick<ProgressState, 'activeTrack' | 'vocabMastery'>,
  vocab: { taught: TaughtWord[]; missed: TaughtWord[] },
): Record<string, WordRecord> {
  const now = new Date();
  const words = getTrack(state.activeTrack).content.vocabulary;
  const idsFor = (word: TaughtWord) =>
    typeof word === 'string' ? vocabIdsForKurdish(word, words) : vocabIdsForKurdish(word.ku, words, word.gloss);
  const missed = new Set(vocab.missed.flatMap(idsFor));
  const mastery = { ...state.vocabMastery };
  for (const id of new Set([...vocab.taught.flatMap(idsFor), ...missed])) {
    const current = mastery[id];
    if (current && !missed.has(id)) continue;
    // The lesson pays by its own scale, so the word keeps its review XP for today.
    mastery[id] = { ...nextVocabMastery(id, current, !missed.has(id), now).mastery, creditDay: current?.creditDay };
  }
  return mastery;
}

/** The longest run an older save can vouch for: a streak badge outlives the streak that earned it. */
const provenStreak = (badgeIds: string[]) =>
  Math.max(0, ...badgeIds.map((id) => Number(/^streak_(\d+)$/.exec(id)?.[1] ?? 0)));

interface ProgressState {
  // User info
  displayName: string;
  avatarIcon: string;
  avatarColor: string;
  totalXp: number;
  currentLevel: number;
  /** Streak to show: 0 once it is over. Worked out from the four fields below, refreshed by checkStreakValidity. */
  streakCount: number;
  // The streak as it is stored (see StreakRecord in streak.ts). Only practice
  // changes these, so opening the app under a wrong clock costs nothing.
  streakRun: number;
  lastActiveDate: string | null;
  forgivenDay: string | null;
  streakBefore: StreakBefore | null;
  /** The longest streak ever reached. */
  bestStreak: number;
  // Per-day XP tally for the daily goal. dailyXp counts XP earned on dailyXpDate;
  // a new day is detected lazily via selectDailyXp (no background timer).
  dailyXp: number;
  dailyXpDate: string | null;
  maxComboEver: number;
  /** Best Word Marathon score per track. */
  rapidFireBest: Partial<Record<TrackId, number>>;
  /** Day key on which the Word Marathon last paid its XP. */
  rapidFireXpDate: string | null;
  /** Badges once earned stay earned (a later broken streak never takes one away). */
  earnedBadgeIds: string[];

  // Progress. These flat maps always hold the *active* track, so every
  // reader of them keeps working untouched; the other tracks sit parked in
  // inactiveTracks until setActiveTrack swaps them in.
  lessonProgress: Record<string, LessonRecord>;
  vocabMastery: Record<string, WordRecord>;
  completedStories: Record<string, boolean>;
  storyBest: Record<string, number>;
  lessonDrafts: Record<string, LessonDraft>;
  activeTrack: TrackId;
  inactiveTracks: InactiveTracks;
  /**
   * False until loadFromStorage has read what is stored. Nothing is saved before
   * that: it would stamp the v2 marker over live v1 data, or an empty profile
   * over progress that could not be read.
   */
  hydrated: boolean;
  /** The stored progress could not be read. It is still there; loadFromStorage tries again. */
  loadError: boolean;
  /**
   * The stored progress was damaged, and this is what the app went on with: the
   * copy made before the v2 update, or nothing. The damaged text is kept.
   */
  recovery: 'backup' | 'empty' | null;
  /** The flashcard session in progress. Not stored: everything in it has already been paid and saved. */
  reviewSession: ReviewSession | null;

  // Actions
  setDisplayName: (name: string) => void;
  setActiveTrack: (next: TrackId) => void;
  setAvatar: (icon: string, color: string) => void;
  completeLesson: (
    lessonId: string,
    score: number,
    xp: number,
    maxCombo?: number,
    vocab?: { taught: TaughtWord[]; missed: TaughtWord[] },
  ) => LessonResult;
  /**
   * Words just missed in a lesson that is still going on. They go to the review
   * deck at once, so leaving the lesson, or the phone closing the app, does not
   * lose them. Nothing else changes: no XP, no streak, no completion. They are
   * not to be passed to completeLesson as well: a lesson can be finished on a
   * later day, and that would count them again.
   */
  noteMissedWords: (missed: TaughtWord[]) => void;
  /** Keep how far a lesson has come, to go on from there. Null starts it over; completeLesson does that too. */
  saveLessonDraft: (lessonId: string, draft: LessonDraft | null) => void;
  /** Mark lessons as passed over (placement test): they open what follows, and earn and count for nothing. */
  skipLessons: (lessonIds: string[]) => void;
  /**
   * Put a word the learner picked (in a story, say) into the review deck, due now.
   * Earns nothing and is not practice; reviewing it later is. False, and nothing
   * changes, when the word is in the deck already.
   */
  addWordToDeck: (vocabId: string) => boolean;
  /** Forget what an earlier flashcard session left open. Call when a session starts. */
  startVocabReview: () => void;
  /**
   * One flashcard answer. A word that was new or due pays its XP and keeps the
   * streak right here, so leaving early, or the phone closing the app, loses nothing.
   */
  updateVocabMastery: (vocabId: string, correct: boolean) => { counted: boolean; xpAwarded: number };
  /** Take back the last flashcard answer with everything it changed. Returns its word, or null when there is none. */
  undoVocabAnswer: () => string | null;
  /**
   * Close the flashcard session and learn what it earned in all. Pays nothing
   * itself, so closing twice cannot pay twice. Reaching the end of a deck counts
   * as practice even when none of its words was due; leaving early does not.
   */
  completeVocabReview: (opts?: { leftEarly?: boolean }) => ReviewResult;
  updateStreak: () => void;
  /** Refresh streakCount for the current day. Changes what is shown, never what is stored. */
  checkStreakValidity: () => void;
  incrementStreak: () => void;
  /**
   * A finished Word Marathon round. missedIds are the words answered wrong: those
   * already in the deck come up for review again today.
   */
  recordRapidFire: (round: { right: number; maxCombo: number; missedIds?: string[] }) => RapidFireResult;
  /**
   * A finished story quiz. The best result is kept whether or not it was passed;
   * only a passed quiz marks the story as read.
   */
  recordStoryQuiz: (storyId: string, quiz: { percent: number; passed: boolean }) => StoryResult;
  /** Practice that earns no XP (e.g. a failed story quiz) still counts for the streak. */
  recordPractice: () => ActivityResult;
  isLessonCompleted: (lessonId: string) => boolean;
  /** Completed or skipped: what unlocking asks (see unlock.ts). */
  isLessonPassed: (lessonId: string) => boolean;
  getLessonScore: (lessonId: string) => number;
  markStoryComplete: (storyId: string) => ActivityResult;
  isStoryComplete: (storyId: string) => boolean;
  getStreakLevel: () => StreakLevel;
  getDueVocabIds: () => string[];
  /**
   * Erase all progress in every track, staying on the current one. Resolves to
   * false, with nothing changed on the screen, when it could not be erased.
   */
  resetProgress: () => Promise<boolean>;
  /**
   * Erase what belongs to one track: its lessons, words, stories and best
   * scores. XP, streak, badges and the profile are of both and stay. Resolves
   * like resetProgress.
   */
  resetTrack: (track: TrackId) => Promise<boolean>;
  /** All progress as the text of a file (see progressTransfer.ts). */
  exportProgress: () => string;
  /** Replace all progress with that of an exported file. On failure nothing changes. */
  importProgress: (text: string) => Promise<{ ok: true } | { ok: false; reason: ImportFailure }>;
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
  const entry = (
    id: TrackId,
    progress: Pick<TrackProgress, 'lessonProgress' | 'vocabMastery' | 'completedStories'>,
  ): TrackSnapshot => {
    const { content, policy } = getTrack(id);
    return {
      lessonProgress: progress.lessonProgress,
      vocabMastery: progress.vocabMastery,
      completedStories: progress.completedStories,
      totalLessons: content.getTotalLessons(),
      totalStories: content.stories.length,
      hasStoryCollection: isStoryCollection(content.stories.length, policy.status),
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
  | 'streakRun' | 'lastActiveDate' | 'forgivenDay' | 'streakBefore' | 'bestStreak' | 'dailyXp' | 'dailyXpDate'
  | 'maxComboEver' | 'rapidFireBest' | 'rapidFireXpDate' | 'earnedBadgeIds'
  | keyof TrackProgress | 'activeTrack' | 'inactiveTracks'
>;

/** The active track's progress, out of the flat fields it lives in. */
const activeProgress = (s: TrackProgress): TrackProgress => ({
  lessonProgress: s.lessonProgress,
  vocabMastery: s.vocabMastery,
  completedStories: s.completedStories,
  storyBest: s.storyBest,
  lessonDrafts: s.lessonDrafts,
});

/** Whether there is anything of this track for resetTrack to erase. */
export function hasTrackProgress(
  s: TrackProgress & Pick<ProgressState, 'activeTrack' | 'inactiveTracks' | 'rapidFireBest'>,
  id: TrackId,
): boolean {
  const progress = id === s.activeTrack ? activeProgress(s) : s.inactiveTracks[id] ?? emptyTrackProgress();
  return s.rapidFireBest[id] !== undefined || Object.values(progress).some((map) => Object.keys(map).length > 0);
}

const initialData = (): ProgressData => ({
  displayName: '',
  avatarIcon: 'sunny',
  avatarColor: '#E85D00',
  totalXp: 0,
  currentLevel: 1,
  maxComboEver: 0,
  rapidFireBest: {},
  rapidFireXpDate: null,
  streakCount: 0,
  streakRun: 0,
  lastActiveDate: null,
  forgivenDay: null,
  streakBefore: null,
  bestStreak: 0,
  dailyXp: 0,
  dailyXpDate: null,
  earnedBadgeIds: [],
  ...emptyTrackProgress(),
  activeTrack: 'kmr',
  inactiveTracks: {},
});

export type StreakSource = Pick<ProgressState, 'streakRun' | 'lastActiveDate' | 'forgivenDay' | 'streakBefore'>;

const streakRecord = (s: StreakSource): StreakRecord => ({
  run: s.streakRun,
  lastActiveDate: s.lastActiveDate,
  forgivenDay: s.forgivenDay,
  before: s.streakBefore,
});

/** Where the streak stands: kept today, still open, or saved by a forgiven day (see StreakStatus). */
export const selectStreakStatus = (s: StreakSource, now: number = Date.now()): StreakStatus =>
  streakStatus(streakRecord(s), new Date(now));

/** One flashcard session: what its answers earned, and the state before the last one. */
interface ReviewSession {
  result: ReviewResult;
  undo: { vocabId: string; state: Partial<ProgressState> } | null;
}

/** Everything a flashcard answer can change, and so what taking it back restores. */
const undoState = (s: ProgressState): Partial<ProgressState> => ({
  vocabMastery: s.vocabMastery,
  totalXp: s.totalXp,
  currentLevel: s.currentLevel,
  dailyXp: s.dailyXp,
  dailyXpDate: s.dailyXpDate,
  streakCount: s.streakCount,
  streakRun: s.streakRun,
  lastActiveDate: s.lastActiveDate,
  forgivenDay: s.forgivenDay,
  streakBefore: s.streakBefore,
  bestStreak: s.bestStreak,
  earnedBadgeIds: s.earnedBadgeIds,
  reviewSession: s.reviewSession && { ...s.reviewSession, undo: null },
});

const noReview = (currentLevel: number): ReviewResult => ({
  leveledUp: false,
  newLevel: currentLevel,
  streakMilestone: null,
  streakForgiven: false,
  newBadgeIds: [],
  xpAwarded: 0,
  reviewed: 0,
});

const addToReview = (session: ReviewResult, next: ActivityResult, reviewed: number): ReviewResult => ({
  leveledUp: session.leveledUp || next.leveledUp,
  newLevel: next.newLevel,
  streakMilestone: next.streakMilestone ?? session.streakMilestone,
  streakForgiven: session.streakForgiven || next.streakForgiven,
  newBadgeIds: [...session.newBadgeIds, ...next.newBadgeIds],
  xpAwarded: session.xpAwarded + next.xpAwarded,
  reviewed: session.reviewed + reviewed,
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

/** Count today toward the streak; reports a newly reached tier and a forgiven day. */
function touchStreak(get: GetState, set: SetState): Pick<ActivityResult, 'streakMilestone' | 'streakForgiven'> {
  const s = get();
  const record = streakRecord(s);
  const prev = validStreak(record);
  const next = nextStreak(record);
  set({
    streakCount: next.run,
    streakRun: next.run,
    lastActiveDate: next.lastActiveDate,
    forgivenDay: next.forgivenDay,
    streakBefore: next.before,
    bestStreak: Math.max(s.bestStreak, next.run),
  });
  const before = streakLevelFor(prev);
  const after = streakLevelFor(next.run);
  return {
    streakMilestone: next.run > prev && after.label !== before.label ? after : null,
    streakForgiven: next.run > prev && next.forgivenDay !== record.forgivenDay,
  };
}

/** Everything that follows from an activity: XP, streak, badges. */
function settleActivity(get: GetState, set: SetState, xp: number): ActivityResult {
  const xpAwarded = Math.max(0, Math.round(xp));
  const level = addXp(get, set, xpAwarded);
  const streak = touchStreak(get, set);
  return { ...level, ...streak, newBadgeIds: awardBadges(get, set), xpAwarded };
}

/** The store's data in the shape it is stored in. */
function toPersisted(state: ProgressData): PersistedProgress {
  return {
    schemaVersion: PROGRESS_SCHEMA_VERSION,
    displayName: state.displayName,
    avatarIcon: state.avatarIcon,
    avatarColor: state.avatarColor,
    totalXp: state.totalXp,
    currentLevel: state.currentLevel,
    streakCount: state.streakRun,
    lastActiveDate: state.lastActiveDate,
    forgivenDay: state.forgivenDay,
    streakBefore: state.streakBefore,
    bestStreak: state.bestStreak,
    dailyXp: state.dailyXp,
    dailyXpDate: state.dailyXpDate,
    maxComboEver: state.maxComboEver,
    rapidFireBest: state.rapidFireBest,
    rapidFireXpDate: state.rapidFireXpDate,
    earnedBadgeIds: state.earnedBadgeIds,
    activeTrack: state.activeTrack,
    tracks: composeTracks(state.activeTrack, activeProgress(state), state.inactiveTracks),
  };
}

/**
 * The Kurmanji stories of version 1.5.4, which did not store badges yet. Stories
 * added since are left out, as the units marked lateAddition are.
 */
const FIRST_STORY_IDS = Array.from({ length: 13 }, (_, i) => `s${i + 1}`);

/**
 * The badges of a save that has none stored. Its learner has been shown them, so
 * they are measured the way they were then: by the longest streak the save can
 * vouch for, whether or not it has ended since, and by the lessons and stories
 * there were, without those that were added later.
 */
function adoptBadges(data: ProgressData, tracks: PersistedProgress['tracks']): string[] {
  const earned = computeBadges({ ...buildSnapshot(data), streakCount: data.bestStreak });
  for (const id of TRACK_IDS) {
    const units = getTrack(id).content.courses.flatMap((c) => c.units);
    const lessons = units.filter((u) => !u.lateAddition).flatMap((u) => u.lessons);
    if (lessons.length > 0 && lessons.every((l) => tracks[id].lessonProgress[l.id]?.completed)) earned.add('all_lessons');
  }
  if (FIRST_STORY_IDS.every((id) => tracks.kmr.completedStories[id])) earned.add('all_stories');
  return Array.from(earned);
}

/** Stored progress in the store's own shape. */
function fromPersisted(loaded: PersistedProgress): ProgressData {
  const active = loaded.tracks[loaded.activeTrack];
  const inactiveTracks: InactiveTracks = {};
  for (const id of TRACK_IDS) {
    if (id !== loaded.activeTrack) inactiveTracks[id] = loaded.tracks[id];
  }
  const streak = {
    streakRun: loaded.streakCount,
    lastActiveDate: loaded.lastActiveDate,
    forgivenDay: loaded.forgivenDay ?? null,
    streakBefore: loaded.streakBefore ?? null,
  };
  const data: ProgressData = {
    displayName: loaded.displayName,
    avatarIcon: loaded.avatarIcon,
    avatarColor: loaded.avatarColor,
    totalXp: loaded.totalXp,
    // Derive level from XP so a stored level can never drift out of sync.
    currentLevel: levelForXp(loaded.totalXp),
    ...streak,
    streakCount: validStreak(streakRecord(streak)),
    bestStreak: Math.max(loaded.bestStreak ?? 0, loaded.streakCount, provenStreak(loaded.earnedBadgeIds ?? [])),
    dailyXp: loaded.dailyXp,
    dailyXpDate: loaded.dailyXpDate,
    maxComboEver: loaded.maxComboEver,
    rapidFireBest: loaded.rapidFireBest ?? {},
    rapidFireXpDate: loaded.rapidFireXpDate ?? null,
    earnedBadgeIds: loaded.earnedBadgeIds ?? [],
    activeTrack: loaded.activeTrack,
    inactiveTracks,
    ...activeProgress(active),
  };
  // Adopted silently: no celebration for badges the learner already had.
  if (!loaded.earnedBadgeIds) data.earnedBadgeIds = adoptBadges(data, loaded.tracks);
  return data;
}

/**
 * What to go on with when the stored text is damaged. The text itself is put
 * aside first, and when that fails so does the load: the next save would
 * overwrite the only copy.
 */
async function recoverDamaged(raw: string): Promise<{ value: PersistedProgress; recovery: 'backup' | 'empty' }> {
  const kept = await readStored(PROGRESS_DAMAGED_KEY);
  // Of two damaged saves the longer one holds more to rescue.
  if (kept === null || raw.length > kept.length) await AsyncStorage.setItem(PROGRESS_DAMAGED_KEY, raw);
  const backup = migrateProgress(await readStored(PROGRESS_BACKUP_KEY));
  return { value: backup.value, recovery: backup.migrated ? 'backup' : 'empty' };
}

/** The Word Marathon record from before it was kept per track; it was made on Kurmanji. */
async function readLegacyBestScore(): Promise<number> {
  try {
    const score = parseInt((await AsyncStorage.getItem(RAPID_FIRE_HIGHSCORE_KEY)) ?? '', 10);
    return score > 0 ? score : 0;
  } catch {
    return 0; // still there for the next launch
  }
}

export const useProgressStore = create<ProgressState>((set, get) => ({
  ...initialData(),
  hydrated: false,
  loadError: false,
  recovery: null,
  reviewSession: null,

  setDisplayName: (name: string) => {
    set({ displayName: name });
    get().saveToStorage();
  },

  setActiveTrack: (next: TrackId) => {
    const state = get();
    if (state.activeTrack === next) return;

    const parked: InactiveTracks = { ...state.inactiveTracks, [state.activeTrack]: activeProgress(state) };
    const incoming = readTrackProgress(parked, next) ?? emptyTrackProgress();
    delete parked[next];

    set({
      activeTrack: next,
      inactiveTracks: parked,
      ...incoming,
      reviewSession: null,
    });
    get().saveToStorage();
  },

  setAvatar: (icon: string, color: string) => {
    set({ avatarIcon: icon, avatarColor: color });
    get().saveToStorage();
  },

  completeLesson: (lessonId, score, xp, maxCombo, vocab) => {
    const state = get();
    const today = dayKey();
    const stored = state.lessonProgress[lessonId];
    // A skipped lesson has a record too, but it is still to be done.
    const existing = stored?.completed ? stored : undefined;
    const prevBestXp = legacyLessonXp(existing);
    const improvement = Math.max(0, Math.round(xp) - prevBestXp);
    // A replay always pays a little, once a day, so there is something to earn
    // when every lesson is done. It never pays less than a real improvement.
    const practiceXp = existing && existing.practisedOn !== today ? XP_PER_LESSON_REPLAY : 0;
    const xpAwarded = Math.max(improvement, practiceXp);
    const improved = !existing || score > existing.score || improvement > 0;
    const xpEarned = prevBestXp + improvement;
    const { [lessonId]: _finished, ...lessonDrafts } = state.lessonDrafts;

    set({
      maxComboEver: Math.max(state.maxComboEver || 0, maxCombo || 0),
      lessonProgress: {
        ...state.lessonProgress,
        [lessonId]: {
          lessonId,
          completed: true,
          score: Math.max(existing?.score ?? 0, score),
          completedAt: improved ? new Date().toISOString() : existing.completedAt,
          xpEarned,
          practisedOn: today,
        },
      },
      lessonDrafts,
    });

    if (vocab) set({ vocabMastery: withLessonWords(state, vocab) });

    const result = settleActivity(get, set, xpAwarded);
    get().saveToStorage();
    const exerciseCount = getTrack(state.activeTrack).content.getExercisesForLesson(lessonId).length;
    return {
      ...result,
      comboBonus: !existing && score >= 100 ? Math.min(comboBonusXp(maxCombo ?? 0), xpAwarded) : 0,
      xpLeft: Math.max(0, maxLessonXp(exerciseCount) - xpEarned),
    };
  },

  noteMissedWords: (missed) => {
    if (missed.length === 0) return;
    set({ vocabMastery: withLessonWords(get(), { taught: [], missed }) });
    get().saveToStorage();
  },

  saveLessonDraft: (lessonId, draft) => {
    const { [lessonId]: _old, ...lessonDrafts } = get().lessonDrafts;
    if (draft) lessonDrafts[lessonId] = draft;
    set({ lessonDrafts });
    get().saveToStorage();
  },

  skipLessons: (lessonIds) => {
    const lessonProgress = { ...get().lessonProgress };
    for (const lessonId of lessonIds) {
      if (!lessonProgress[lessonId]?.completed) lessonProgress[lessonId] = { lessonId, completed: false, score: 0, skipped: true };
    }
    set({ lessonProgress });
    get().saveToStorage();
  },

  addWordToDeck: (vocabId) => {
    const { vocabMastery } = get();
    if (vocabMastery[vocabId]) return false;
    const added: WordRecord = { vocabId, masteryLevel: 0, nextReviewAt: new Date().toISOString() };
    set({ vocabMastery: { ...vocabMastery, [vocabId]: added } });
    get().saveToStorage();
    return true;
  },

  startVocabReview: () => set({ reviewSession: null }),

  updateVocabMastery: (vocabId: string, correct: boolean) => {
    const state = get();
    const { mastery, counted } = nextVocabMastery(vocabId, state.vocabMastery[vocabId], correct);
    set({ vocabMastery: { ...state.vocabMastery, [vocabId]: mastery } });
    let result = state.reviewSession?.result ?? noReview(state.currentLevel);
    if (counted) result = addToReview(result, settleActivity(get, set, XP_PER_REVIEWED_WORD), 1);
    set({ reviewSession: { result, undo: { vocabId, state: undoState(state) } } });
    get().saveToStorage();
    return { counted, xpAwarded: counted ? XP_PER_REVIEWED_WORD : 0 };
  },

  undoVocabAnswer: () => {
    const undo = get().reviewSession?.undo;
    if (!undo) return null;
    set(undo.state);
    get().saveToStorage();
    return undo.vocabId;
  },

  completeVocabReview: (opts) => {
    const state = get();
    let result = state.reviewSession?.result ?? noReview(state.currentLevel);
    if (!opts?.leftEarly) result = addToReview(result, settleActivity(get, set, 0), 0);
    set({ reviewSession: null });
    get().saveToStorage();
    return result;
  },

  updateStreak: () => {
    get().incrementStreak();
  },

  checkStreakValidity: () => {
    const s = get();
    const valid = validStreak(streakRecord(s));
    if (valid !== s.streakCount) set({ streakCount: valid });
  },

  incrementStreak: () => {
    touchStreak(get, set);
    get().saveToStorage();
  },

  recordPractice: () => {
    const result = settleActivity(get, set, 0);
    get().saveToStorage();
    return result;
  },

  recordRapidFire: ({ right, maxCombo, missedIds = [] }) => {
    const state = get();
    const today = dayKey();
    const counted = right >= RAPID_FIRE_MIN_RIGHT;
    const xp = counted && state.rapidFireXpDate !== today ? XP_PER_RAPID_FIRE : 0;
    const prevBest = state.rapidFireBest[state.activeTrack] ?? 0;
    const isNewBest = right > prevBest;

    // Against the clock a slip says less than one on a flashcard, so the word
    // keeps its level, but it comes back today and is on the list of weak words.
    // Knowing it then is no step up: its interval was cut short.
    // As with flashcards, a word that was not due gives its review XP away.
    const now = new Date();
    const nowIso = now.toISOString();
    const vocabMastery = { ...state.vocabMastery };
    for (const id of missedIds) {
      const word = vocabMastery[id];
      if (!word) continue;
      const creditDay = isDue(word, now) ? word.creditDay : today;
      vocabMastery[id] = { ...word, nextReviewAt: nowIso, missedAt: nowIso, creditDay };
    }

    set({
      vocabMastery,
      maxComboEver: Math.max(state.maxComboEver, maxCombo),
      rapidFireBest: isNewBest ? { ...state.rapidFireBest, [state.activeTrack]: right } : state.rapidFireBest,
      rapidFireXpDate: xp > 0 ? today : state.rapidFireXpDate,
    });
    const result: ActivityResult = counted
      ? settleActivity(get, set, xp)
      : { ...noReview(state.currentLevel), newBadgeIds: awardBadges(get, set) };
    get().saveToStorage();
    return { ...result, counted, best: Math.max(prevBest, right), isNewBest };
  },

  isLessonCompleted: (lessonId: string) => {
    return get().lessonProgress[lessonId]?.completed ?? false;
  },

  isLessonPassed: (lessonId: string) => isPassed(get().lessonProgress[lessonId]),

  getLessonScore: (lessonId: string) => {
    return get().lessonProgress[lessonId]?.score ?? 0;
  },

  markStoryComplete: (storyId: string) => {
    const alreadyDone = !!get().completedStories[storyId];
    if (!alreadyDone) {
      set({ completedStories: { ...get().completedStories, [storyId]: true } });
    }
    const result = settleActivity(get, set, alreadyDone ? 0 : STORY_XP);
    get().saveToStorage();
    return result;
  },

  recordStoryQuiz: (storyId, { percent, passed }) => {
    const { storyBest, completedStories, markStoryComplete, recordPractice } = get();
    const bestBefore = storyBest[storyId] ?? null;
    // A finished story was passed at least once, so a failed run is never its best.
    // One finished before results were kept has none, and goes without until it is
    // passed again. Both of the calls below save.
    if (passed || !completedStories[storyId]) {
      set({ storyBest: { ...storyBest, [storyId]: Math.max(bestBefore ?? 0, percent) } });
    }
    return { ...(passed ? markStoryComplete(storyId) : recordPractice()), bestBefore };
  },

  isStoryComplete: (storyId: string) => {
    return get().completedStories[storyId] ?? false;
  },

  getStreakLevel: () => {
    return streakLevelFor(get().streakCount);
  },

  getDueVocabIds: () => selectDueVocabIds(get().vocabMastery),

  resetProgress: async () => {
    const fresh = { ...initialData(), activeTrack: get().activeTrack };
    try {
      // The copies go too: the user asked to erase their progress, and a shadow
      // of it on disk would come back with the next migration or recovery.
      await AsyncStorage.multiRemove([PROGRESS_BACKUP_KEY, PROGRESS_DAMAGED_KEY, RAPID_FIRE_HIGHSCORE_KEY]);
      await AsyncStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(toPersisted(fresh)));
    } catch (e) {
      console.error('Failed to reset progress:', e);
      return false;
    }
    set({ ...fresh, hydrated: true, loadError: false, recovery: null, reviewSession: null });
    return true;
  },

  resetTrack: async (track) => {
    const before = get();
    if (!before.hydrated) return false;
    const erasedFrom = (state: ProgressState): Partial<ProgressData> => {
      const { [track]: _best, ...rapidFireBest } = state.rapidFireBest;
      return {
        ...(track === state.activeTrack
          ? emptyTrackProgress()
          : { inactiveTracks: { ...state.inactiveTracks, [track]: emptyTrackProgress() } }),
        rapidFireBest,
        // Shown as earned until now, partly on the strength of what goes.
        earnedBadgeIds: Array.from(earnedBadgeSet(state)),
      };
    };
    try {
      await AsyncStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(toPersisted({ ...before, ...erasedFrom(before) })));
    } catch (e) {
      console.error('Failed to reset a track:', e);
      return false;
    }
    // The learner may have switched variety meanwhile, which swaps the two tracks and
    // saves both of them.
    const now = get();
    set({ ...erasedFrom(now), reviewSession: null });
    if (now !== before) await get().saveToStorage();
    if (track === 'kmr') {
      try {
        // Both hold Kurmanji alone and would bring it back. The damaged text stays:
        // it is never read again, and it may be the only copy of the other track.
        await AsyncStorage.multiRemove([PROGRESS_BACKUP_KEY, RAPID_FIRE_HIGHSCORE_KEY]);
      } catch (e) {
        console.error('Failed to remove the older copies of a track:', e);
      }
    }
    return true;
  },

  exportProgress: () => serializeProgress(toPersisted(get())),

  importProgress: async (text: string) => {
    const file = parseProgressFile(text);
    if (!file.ok) return file;
    if (!get().hydrated) return { ok: false, reason: 'not_saved' };
    const data = fromPersisted(file.progress);
    try {
      await AsyncStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(toPersisted(data)));
    } catch (e) {
      console.error('Failed to save imported progress:', e);
      return { ok: false, reason: 'not_saved' };
    }
    set({ ...data, recovery: null, reviewSession: null });
    try {
      // Left in place, the old record of this phone would join the imported
      // progress at the next start.
      await AsyncStorage.removeItem(RAPID_FIRE_HIGHSCORE_KEY);
    } catch (e) {
      console.error('Failed to remove the old Word Marathon record:', e);
    }
    return { ok: true };
  },

  loadFromStorage: async () => {
    set({ loadError: false });
    let value: PersistedProgress;
    let recovery: ProgressState['recovery'] = null;
    let migratedFrom: string | null = null;
    try {
      const raw = await readStored(PROGRESS_STORAGE_KEY);
      const outcome = migrateProgress(raw);
      value = outcome.value;
      if (raw !== null && outcome.damaged) ({ value, recovery } = await recoverDamaged(raw));
      if (outcome.migrated) migratedFrom = raw;
    } catch (e) {
      // Not hydrated, so nothing can be saved over what could not be read.
      console.error('Failed to load progress:', e);
      set({ loadError: true });
      return;
    }

    if (migratedFrom !== null) {
      try {
        // The v1 string is the only way back if the user rolls back to an older
        // build, so it is written before the new payload and only ever once.
        const existingBackup = await AsyncStorage.getItem(PROGRESS_BACKUP_KEY);
        if (existingBackup === null) {
          await AsyncStorage.setItem(PROGRESS_BACKUP_KEY, migratedFrom);
        }
        await AsyncStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(value));
      } catch (e) {
        console.error('Failed to store migrated progress:', e);
      }
    }

    const data = fromPersisted(value);
    const legacyBest = await readLegacyBestScore();
    if (legacyBest > (data.rapidFireBest.kmr ?? 0)) data.rapidFireBest = { ...data.rapidFireBest, kmr: legacyBest };
    set({ ...data, recovery, reviewSession: null, hydrated: true });
    if (__DEV__) {
      const kmr = value.tracks.kmr;
      console.log(
        `[Fêrbûn Progress] v1→v2 migration ${migratedFrom !== null ? 'ran' : 'not needed'}; kmr carries ` +
          `${Object.keys(kmr.lessonProgress).length} lessons, ` +
          `${Object.keys(kmr.vocabMastery).length} vocab entries, ` +
          `${Object.keys(kmr.completedStories).length} stories; active track ${value.activeTrack}`,
      );
    }
  },

  saveToStorage: async () => {
    const state = get();
    if (!state.hydrated) return;
    try {
      await AsyncStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(toPersisted(state)));
    } catch (e) {
      console.error('Failed to save progress:', e);
    }
  },
}));
