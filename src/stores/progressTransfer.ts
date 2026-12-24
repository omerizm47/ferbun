// Fêrbûn: progress as a file the learner can keep or carry to another phone.
// Pure text in, text out: picking, sharing and saving files is up to the screen,
// and applying a file is up to the store. A file goes through the same reader as
// the stored progress, so nothing in it can reach the store unchecked.

import {
  PROGRESS_SCHEMA_VERSION,
  PersistedProgress,
  TRACK_IDS,
  migrateProgress,
} from './progressMigration';

const FILE_KIND = 'ferbun-progress';
/** Version of the envelope. The progress inside carries its own schemaVersion. */
export const PROGRESS_FILE_VERSION = 1;

export type ImportFailure =
  /** Not readable text: another kind of file, or one that was cut off. */
  | 'unreadable'
  /** Readable, but not a progress file of this app. */
  | 'not_progress'
  /** Written by a newer version of the app than this one. */
  | 'newer_version'
  /** The file is fine, but it could not be stored on this device. Nothing was changed. */
  | 'not_saved';

/** What a file holds, for asking the learner before it replaces what is on the phone. */
export interface ProgressSummary {
  exportedAt: string | null;
  totalXp: number;
  lessons: number;
  words: number;
  stories: number;
}

export type ParsedProgressFile =
  | { ok: true; progress: PersistedProgress; summary: ProgressSummary }
  | { ok: false; reason: ImportFailure };

export function serializeProgress(progress: PersistedProgress, now: Date = new Date()): string {
  return JSON.stringify({ kind: FILE_KIND, version: PROGRESS_FILE_VERSION, exportedAt: now.toISOString(), progress });
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

export function parseProgressFile(text: string): ParsedProgressFile {
  let file: unknown;
  try {
    // Some editors and cloud drives put a byte order mark in front.
    file = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    return { ok: false, reason: 'unreadable' };
  }
  if (!isRecord(file) || file.kind !== FILE_KIND || typeof file.version !== 'number') return { ok: false, reason: 'not_progress' };
  if (file.version > PROGRESS_FILE_VERSION) return { ok: false, reason: 'newer_version' };

  const { progress } = file;
  if (!isRecord(progress) || typeof progress.schemaVersion !== 'number' || !isRecord(progress.tracks)) {
    return { ok: false, reason: 'not_progress' };
  }
  if (progress.schemaVersion > PROGRESS_SCHEMA_VERSION) return { ok: false, reason: 'newer_version' };

  const { value } = migrateProgress(progress);
  const tracks = TRACK_IDS.map((id) => value.tracks[id]);
  const count = (perTrack: (track: (typeof tracks)[number]) => number) => tracks.reduce((n, track) => n + perTrack(track), 0);
  return {
    ok: true,
    progress: value,
    summary: {
      exportedAt: typeof file.exportedAt === 'string' && !isNaN(Date.parse(file.exportedAt)) ? file.exportedAt : null,
      totalXp: value.totalXp,
      lessons: count((track) => Object.values(track.lessonProgress).filter((l) => l.completed).length),
      words: count((track) => Object.keys(track.vocabMastery).length),
      stories: count((track) => Object.values(track.completedStories).filter(Boolean).length),
    },
  };
}
