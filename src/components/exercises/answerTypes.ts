import type { MatchPair } from '../../data/types';
import type { AnswerNote } from '../../utils/answers';

/** Extra detail an exercise can report alongside a right/wrong verdict. */
export interface AnswerMeta {
  /**
   * Set when a typed answer was almost letter-for-letter right: accepted with
   * something off (`rojbas`), or missed by an l/ll or r/rr alone. Holds the
   * correct spelling (`rojbaş`) so the feedback sheet can teach it.
   */
  spelling?: string;
  /** What was off about the spelling. Always comes with `spelling`. */
  note?: AnswerNote;
  /**
   * Set when the learner tapped "I don't know" instead of answering. Always
   * comes with a false verdict: the question counts as missed and returns later
   * in the lesson, but the feedback sheet shows the answer without a "wrong".
   */
  gaveUp?: boolean;
  /**
   * The pairs of a matching exercise that took more than one try. Comes with a
   * false verdict, though the board is finished: every pair was matched in the
   * end, so the exercise does not return, but these words are worth a review.
   */
  missedPairs?: MatchPair[];
}

export type AnswerHandler = (correct: boolean, meta?: AnswerMeta) => void;
