import { useCallback, useRef, useState } from 'react';
import type { Exercise } from '../../data/types';
import { playSound } from '../../utils/sounds';
import type { AnswerMeta } from '../exercises/answerTypes';
import type { Run } from './draft';
import type { Missed } from './missed';

/** How the question on screen was answered. */
export interface Verdict {
  correct: boolean;
  meta: AnswerMeta;
  /** Right answers in a row up to this one; 0 in the retry round. */
  combo: number;
  /** The run this miss ended; 0 when it was too short to have been shown. */
  endedCombo: number;
}

/** A run is worth showing from three right answers on. */
export const COMBO_SHOWN = 3;

/**
 * One run through a lesson. Every exercise is asked once, and those that were
 * missed come back at the end until they are answered right. Score and combo go
 * by the first round alone: a retry follows right after its answer was shown,
 * so it neither builds a run nor mends the score. A miss ends the run in both.
 *
 * `from` is a run that was left halfway. `onMiss` is called at the first miss of
 * each exercise, `onProgress` at every answer but the last with the run as it
 * goes on from there.
 */
export function useLessonSession(
  exercises: Exercise[],
  onMiss: (missed: Missed) => void,
  onProgress: (run: Run) => void,
  from?: Run,
) {
  const [queue, setQueue] = useState(from?.queue ?? exercises);
  const [index, setIndex] = useState(from?.index ?? 0);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [missed, setMissed] = useState<Missed[]>(from?.missed ?? []);
  const [combo, setCombo] = useState(from?.combo ?? 0);
  const [maxCombo, setMaxCombo] = useState(from?.maxCombo ?? 0);
  // A fast double tap arrives before the next render: one verdict per question,
  // one step per verdict.
  const locked = useRef(false);

  const exercise: Exercise | undefined = queue[index];
  const firstTry = index < exercises.length;

  const answer = useCallback((correct: boolean, meta: AnswerMeta = {}) => {
    if (locked.current || !exercise) return;
    locked.current = true;
    const run = correct && firstTry ? combo + 1 : 0;
    const nextCombo = firstTry || !correct ? run : combo;
    const nextMaxCombo = Math.max(maxCombo, run);
    setVerdict({ correct, meta, combo: run, endedCombo: !correct && combo >= COMBO_SHOWN ? combo : 0 });
    setCombo(nextCombo);
    setMaxCombo(nextMaxCombo);
    // "I don't know" and a finished board with slips are no mistakes to buzz at.
    playSound(correct ? 'correct' : meta.gaveUp || meta.missedPairs ? 'click' : 'wrong');

    // A matching board only ends with every pair found, so it is not asked again.
    const nextQueue = correct || meta.missedPairs ? queue : [...queue, exercise];
    let nextMissed = missed;
    if (!correct && !missed.some((m) => m.exercise.id === exercise.id)) {
      const miss: Missed = { exercise, ...(meta.missedPairs && { pairs: meta.missedPairs }) };
      nextMissed = [...missed, miss];
      onMiss(miss);
    }
    setQueue(nextQueue);
    setMissed(nextMissed);

    // After the last question there is nothing to go on with. A run left before its
    // result is shown stays where the answer before put it, and asks this one again.
    if (index + 1 < nextQueue.length) {
      onProgress({ queue: nextQueue, index: index + 1, missed: nextMissed, combo: nextCombo, maxCombo: nextMaxCombo });
    }
  }, [exercise, firstTry, queue, index, combo, maxCombo, missed, onMiss, onProgress]);

  /** Moves past the verdict. False when that was the last question. */
  const advance = useCallback((): boolean | undefined => {
    if (!locked.current) return undefined;
    if (index + 1 >= queue.length) return false;
    locked.current = false;
    setVerdict(null);
    setIndex((i) => i + 1);
    return true;
  }, [index, queue.length]);

  // Every question asked so far was either solved or put at the end of the queue again.
  const asked = index + (verdict ? 1 : 0);
  return {
    exercise,
    index,
    asked: queue.length,
    verdict,
    solved: asked - (queue.length - exercises.length),
    missed,
    /** The run to show beside the progress bar. It ends with the first round. */
    combo: firstTry ? combo : 0,
    maxCombo,
    answer,
    advance,
  };
}
