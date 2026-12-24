// Fêrbûn: the persisted progress shape and its one-way migration to v2.
// Imports types and the track registry only: no zustand, no AsyncStorage, so
// the self-check exercises the real function instead of a copy of it.
//
// v1 (shipped through 1.3.0) stored the profile globals plus three flat maps
// under @ferbun_progress with no version marker. v2 keeps every global at the
// same top-level key with the same name and type and moves the three maps under
// tracks[id]. The migration never reads, recomputes or repairs a global, which
// is what makes XP, level, streak and the badge inputs structurally safe.

import { TrackId, isTrackId } from '../data/tracks';
import type { UserProgress, VocabMastery } from '../data/types';
import type { StreakBefore } from './streak';

export const PROGRESS_STORAGE_KEY = '@ferbun_progress';
/** The untouched v1 string, written once. Read again only when the live key is damaged. */
export const PROGRESS_BACKUP_KEY = '@ferbun_progress_v1_backup';
/** Stored text that could not be read as progress, kept so that starting over does not destroy it. */
export const PROGRESS_DAMAGED_KEY = '@ferbun_progress_damaged';
export const PROGRESS_SCHEMA_VERSION = 2;

/** A lesson as it is stored. The added fields are optional: older saves do not have them. */
export interface LessonRecord extends UserProgress {
  /** Passed over by the placement test. Opens what comes after it and counts for nothing else. */
  skipped?: boolean;
  /** Day key of the last run, because a replay pays its practice XP once a day. */
  practisedOn?: string;
}

/** A word as it is stored. The added fields are optional: older saves do not have them. */
export interface WordRecord extends VocabMastery {
  /** When the learner last missed the word. Gone once they knew it again. */
  missedAt?: string;
  /** When a miss last took a level. One in the Word Marathon takes none. */
  droppedAt?: string;
  /** Day key on which the word last used up its review XP for the day. */
  creditDay?: string;
}

/** A lesson left halfway: enough to go on with the next question. Meant to be read by restoreRun. */
export interface LessonDraft {
  /** Exercise ids in the order they are asked: the first round, then the misses that come again. */
  queue: string[];
  /** Place in the queue of the question to ask next. */
  index: number;
  /** What was not right at the first try. `pairs` holds the words of a matching board that took more than one. */
  missed: { id: string; pairs?: string[] }[];
  combo: number;
  maxCombo: number;
}

export interface TrackProgress {
  lessonProgress: Record<string, LessonRecord>;
  vocabMastery: Record<string, WordRecord>;
  completedStories: Record<string, boolean>;
  /** Best quiz result per story, in percent. Older saves have none, not even for a story that was passed. */
  storyBest: Record<string, number>;
  /** Lessons left halfway. */
  lessonDrafts: Record<string, LessonDraft>;
}

export interface PersistedProgress {
  schemaVersion: number;
  displayName: string;
  avatarIcon: string;
  avatarColor: string;
  totalXp: number;
  currentLevel: number;
  /** The run that ended on lastActiveDate, whether or not it is still alive. */
  streakCount: number;
  lastActiveDate: string | null;
  forgivenDay?: string | null;
  streakBefore?: StreakBefore | null;
  bestStreak?: number;
  dailyXp: number;
  dailyXpDate: string | null;
  maxComboEver: number;
  /** Best Word Marathon score per track. */
  rapidFireBest?: Partial<Record<TrackId, number>>;
  /** Day key on which the Word Marathon last paid its XP. */
  rapidFireXpDate?: string | null;
  /** Absent in saves made before badges were stored; the store adopts what is earned on load. */
  earnedBadgeIds?: string[];
  activeTrack: TrackId;
  tracks: Record<TrackId, TrackProgress>;
}

/** Every track except the active one, whose maps live in the store's flat fields. */
export type InactiveTracks = Partial<Record<TrackId, TrackProgress>>;

export interface MigrationOutcome {
  value: PersistedProgress;
  migrated: boolean;
  /** Something was stored, but it is not readable as progress. `value` is then the empty default. */
  damaged: boolean;
}

// Typed as a total Record, so a track id added to the registry fails to compile
// here until it has been given a storage slot.
const TRACK_SLOTS: Record<TrackId, true> = { kmr: true, ckb: true };

export const TRACK_IDS = Object.keys(TRACK_SLOTS) as TrackId[];

/** Everything shipped before v2 was Kurmanji, so that is where the flat maps land. */
const LEGACY_TRACK: TrackId = 'kmr';

export function emptyTrackProgress(): TrackProgress {
  return { lessonProgress: {}, vocabMastery: {}, completedStories: {}, storyBest: {}, lessonDrafts: {} };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// Own enumerable keys only. A bare index would resolve 'toString' and every
// other Object.prototype member as if it were a stored track.
function ownEntries(value: unknown): Map<string, unknown> {
  return isRecord(value) ? new Map(Object.entries(value)) : new Map<string, unknown>();
}

// The store indexes into all of these maps and reads fields off every entry, so a
// map that is not an object becomes {} and an entry that `read` refuses is left
// out. fromEntries, because assigning a stored '__proto__' key would not store it.
function readMap<T>(value: unknown, read: (entry: unknown, id: string) => T | undefined): Record<string, T> {
  const kept: [string, T][] = [];
  for (const [id, entry] of ownEntries(value)) {
    const good = read(entry, id);
    if (good !== undefined) kept.push([id, good]);
  }
  return Object.fromEntries(kept);
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

function readLesson(entry: unknown, lessonId: string): LessonRecord | undefined {
  if (!isRecord(entry)) return undefined;
  return { ...entry, lessonId, completed: entry.completed === true, score: clamp(num(entry.score, 0), 0, 100) };
}

function readWord(entry: unknown, vocabId: string): WordRecord | undefined {
  if (!isRecord(entry)) return undefined;
  const word: WordRecord = { ...entry, vocabId, masteryLevel: clamp(Math.floor(num(entry.masteryLevel, 0)), 0, 5) };
  for (const field of ['nextReviewAt', 'lastReviewedAt', 'missedAt', 'droppedAt'] as const) {
    if (field in word && (typeof word[field] !== 'string' || isNaN(Date.parse(word[field])))) delete word[field];
  }
  return word;
}

const readFlag = (entry: unknown) => (typeof entry === 'boolean' ? entry : undefined);

const readPercent = (entry: unknown) =>
  (typeof entry === 'number' && Number.isFinite(entry) ? clamp(Math.round(entry), 0, 100) : undefined);

/** Only the form is checked here. Whether it still fits the lesson is for restoreRun to say. */
function readDraft(entry: unknown): LessonDraft | undefined {
  if (!isRecord(entry)) return undefined;
  const queue = strings(entry.queue) ?? [];
  const { index } = entry;
  if (typeof index !== 'number' || !Number.isInteger(index) || index < 1 || index >= queue.length) return undefined;
  const missed = (Array.isArray(entry.missed) ? entry.missed : []).flatMap((miss: unknown) => {
    if (!isRecord(miss) || typeof miss.id !== 'string') return [];
    const pairs = strings(miss.pairs);
    return [{ id: miss.id, ...(pairs && { pairs }) }];
  });
  return { queue, index, missed, combo: tally(entry.combo), maxCombo: tally(entry.maxCombo) };
}

function str(value: unknown, fallback: string): string {
  return typeof value === 'string' && value !== '' ? value : fallback;
}

/** Screens append an alpha channel to the colour, so only the plain #RRGGBB form will do. */
function hexColor(value: unknown, fallback: string): string {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
}

function nullableStr(value: unknown): string | null {
  return typeof value === 'string' && value !== '' ? value : null;
}

function num(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

/** A count or a tally: never negative. */
function tally(value: unknown): number {
  return Math.max(0, num(value, 0));
}

function readBefore(value: unknown): StreakBefore | null {
  if (!isRecord(value)) return null;
  const lastActiveDate = nullableStr(value.lastActiveDate);
  if (lastActiveDate === null) return null;
  return { run: tally(value.run), lastActiveDate, startedFrom: tally(value.startedFrom) };
}

function readBestScores(value: unknown): Partial<Record<TrackId, number>> {
  const scores: Partial<Record<TrackId, number>> = {};
  for (const [id, score] of ownEntries(value)) if (isTrackId(id)) scores[id] = tally(score);
  return scores;
}

function strings(value: unknown): string[] | undefined {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : undefined;
}

function normalizeTrackProgress(value: unknown): TrackProgress {
  const source = isRecord(value) ? value : {};
  return {
    lessonProgress: readMap(source.lessonProgress, readLesson),
    vocabMastery: readMap(source.vocabMastery, readWord),
    completedStories: readMap(source.completedStories, readFlag),
    storyBest: readMap(source.storyBest, readPercent),
    lessonDrafts: readMap(source.lessonDrafts, readDraft),
  };
}

export function readTrackProgress(source: unknown, id: TrackId): TrackProgress | undefined {
  const found = ownEntries(source).get(id);
  return found === undefined ? undefined : normalizeTrackProgress(found);
}

/** The `tracks` field a save writes: the active track's live maps plus the parked ones. */
export function composeTracks(
  activeTrack: TrackId,
  active: TrackProgress,
  inactive: InactiveTracks,
): Record<TrackId, TrackProgress> {
  const tracks = {} as Record<TrackId, TrackProgress>;
  for (const id of TRACK_IDS) {
    tracks[id] =
      id === activeTrack ? normalizeTrackProgress(active) : readTrackProgress(inactive, id) ?? emptyTrackProgress();
  }
  return tracks;
}

export function defaultProgress(): PersistedProgress {
  return {
    schemaVersion: PROGRESS_SCHEMA_VERSION,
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
    activeTrack: LEGACY_TRACK,
    tracks: composeTracks(LEGACY_TRACK, emptyTrackProgress(), {}),
  };
}

function parseRaw(raw: unknown): Record<string, unknown> | null {
  if (typeof raw === 'string') {
    try {
      const parsed: unknown = JSON.parse(raw);
      return isRecord(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }
  return isRecord(raw) ? raw : null;
}

/**
 * Reads a stored blob (the raw string or an already-parsed value) and returns
 * the v2 payload plus whether anything was actually migrated. `migrated: false`
 * means the caller must not write: nothing to convert, so no backup either.
 */
export function migrateProgress(raw: unknown): MigrationOutcome {
  const source = parseRaw(raw);
  if (!source) return { value: defaultProgress(), migrated: false, damaged: raw !== null && raw !== undefined };

  const version = num(source.schemaVersion, 0);
  const current = version >= PROGRESS_SCHEMA_VERSION;
  const flat = normalizeTrackProgress(source);

  const tracks = {} as Record<TrackId, TrackProgress>;
  for (const id of TRACK_IDS) {
    const stored = readTrackProgress(source.tracks, id) ?? emptyTrackProgress();
    tracks[id] =
      current || id !== LEGACY_TRACK
        ? stored
        : {
            ...stored,
            // A per-track entry already written for a key wins over the flat one.
            lessonProgress: { ...flat.lessonProgress, ...stored.lessonProgress },
            vocabMastery: { ...flat.vocabMastery, ...stored.vocabMastery },
            completedStories: { ...flat.completedStories, ...stored.completedStories },
          };
  }

  return {
    value: {
      schemaVersion: PROGRESS_SCHEMA_VERSION,
      displayName: str(source.displayName, ''),
      avatarIcon: str(source.avatarIcon, 'sunny'),
      avatarColor: hexColor(source.avatarColor, '#E85D00'),
      totalXp: tally(source.totalXp),
      currentLevel: num(source.currentLevel, 1),
      streakCount: tally(source.streakCount),
      lastActiveDate: nullableStr(source.lastActiveDate),
      forgivenDay: nullableStr(source.forgivenDay),
      streakBefore: readBefore(source.streakBefore),
      bestStreak: tally(source.bestStreak),
      dailyXp: tally(source.dailyXp),
      dailyXpDate: nullableStr(source.dailyXpDate),
      maxComboEver: tally(source.maxComboEver),
      rapidFireBest: readBestScores(source.rapidFireBest),
      rapidFireXpDate: nullableStr(source.rapidFireXpDate),
      earnedBadgeIds: strings(source.earnedBadgeIds),
      activeTrack: isTrackId(source.activeTrack) ? source.activeTrack : LEGACY_TRACK,
      tracks,
    },
    migrated: !current,
    damaged: false,
  };
}
