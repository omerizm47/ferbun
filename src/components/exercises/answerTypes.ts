/** Extra detail an exercise can report alongside a right/wrong verdict. */
export interface AnswerMeta {
  /**
   * Set when a typed answer was accepted only because the learner could not
   * type Kurmanji's special letters (e.g. typed `rojbas`). Holds the correct
   * spelling (`rojbaş`) so the feedback sheet can teach it.
   */
  spelling?: string;
}

export type AnswerHandler = (correct: boolean, meta?: AnswerMeta) => void;
