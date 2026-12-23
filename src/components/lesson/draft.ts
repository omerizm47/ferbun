import type { Exercise } from '../../data/types';
import type { LessonDraft } from '../../stores/progressMigration';
import type { Missed } from './missed';

/** Where a run through a lesson stands: all it takes to go on from there. */
export interface Run {
  /** What is asked, in order: the first round, then the misses that come again. */
  queue: Exercise[];
  /** Place in the queue of the question to ask next. */
  index: number;
  missed: Missed[];
  combo: number;
  maxCombo: number;
}

export const toDraft = ({ queue, missed, ...run }: Run): LessonDraft => ({
  ...run,
  queue: queue.map((ex) => ex.id),
  missed: missed.map(({ exercise, pairs }) => ({ id: exercise.id, ...(pairs && { pairs: pairs.map((p) => p.ku) }) })),
});

/**
 * The run a stored draft stands for. Undefined when there is none, and when it no
 * longer fits because an update added or dropped exercises. Only their ids are
 * compared, so that correcting the text of one does not cost the learner their place.
 */
export function restoreRun(draft: LessonDraft | undefined, exercises: Exercise[]): Run | undefined {
  if (!draft || draft.index < 1 || draft.index >= draft.queue.length) return undefined;
  const byId = new Map(exercises.map((ex) => [ex.id, ex]));
  const firstRound = new Set(draft.queue.slice(0, exercises.length));
  if (firstRound.size !== exercises.length || !exercises.every((ex) => firstRound.has(ex.id))) return undefined;

  const missed = draft.missed.flatMap(({ id, pairs }): Missed[] => {
    const exercise = byId.get(id);
    return exercise ? [{ exercise, ...(pairs && { pairs: exercise.pairs?.filter((p) => pairs.includes(p.ku)) }) }] : [];
  });
  const missedIds = new Set(missed.map((miss) => miss.exercise.id));
  const again = draft.queue.slice(exercises.length);
  if (missed.length !== draft.missed.length || !again.every((id) => missedIds.has(id))) return undefined;

  return { queue: draft.queue.map((id) => byId.get(id)!), index: draft.index, missed, combo: draft.combo, maxCombo: draft.maxCombo };
}
