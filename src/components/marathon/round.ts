import type { VocabWord } from '../../data/types';
import type { CardState } from '../../utils/rapidFire';

export const START_SECONDS = 30;
/** Right answers buy time, so without a limit a fluent player would never be done. */
export const ROUND_LIMIT_SECONDS = 90;
/** A round without a clock is this many words long. */
export const UNTIMED_CARDS = 20;
const RIGHT_BONUS_SECONDS = 1;
const WRONG_PENALTY_SECONDS = 2;

/** One round of the Word Marathon. Plain data: the functions below return the next state and change nothing. */
export interface Round {
  timed: boolean;
  /**
   * asking: a card is up and the clock runs. correcting: the right meaning is
   * shown after a mistake. paused: the app was left. The clock stands still in
   * both, and neither can be answered.
   */
  phase: 'asking' | 'correcting' | 'paused' | 'over';
  /** Why the round is over: the clock ran out, all cards were asked, or the learner closed it. */
  ending?: 'time' | 'done' | 'left';
  card: CardState;
  /** Seconds left, or cards left in a round without a clock. */
  left: number;
  /** Seconds the clock has run. */
  played: number;
  asked: number;
  right: number;
  combo: number;
  maxCombo: number;
  /** Words answered wrong, each once, in the order they came up. */
  missed: VocabWord[];
}

export function startRound(timed: boolean, card: CardState): Round {
  return {
    timed, phase: 'asking', card, left: timed ? START_SECONDS : UNTIMED_CARDS,
    played: 0, asked: 0, right: 0, combo: 0, maxCombo: 0, missed: [],
  };
}

const end = (round: Round, ending: Round['ending']): Round => ({ ...round, phase: 'over', ending });

/** The next card, or the end if nothing is left. */
function goOn(round: Round, deal: () => CardState): Round {
  if (round.left <= 0) return end(round, round.timed ? 'time' : 'done');
  return { ...round, phase: 'asking', card: deal() };
}

/** One second passes. */
export function tick(round: Round): Round {
  if (!round.timed || round.phase !== 'asking') return round;
  const next = { ...round, left: round.left - 1, played: round.played + 1 };
  return next.left <= 0 ? end(next, 'time') : next;
}

/** The learner judges the pair on the card. */
export function answer(round: Round, saysCorrect: boolean, deal: () => CardState): Round {
  if (round.phase !== 'asking') return round;
  const { card, timed, missed } = round;
  const isRight = saysCorrect === card.isCandidateCorrect;
  // What a bonus can still add shrinks with the time played, which is what ends the round.
  const most = Math.min(START_SECONDS, ROUND_LIMIT_SECONDS - round.played);
  const seconds = isRight ? Math.min(most, round.left + RIGHT_BONUS_SECONDS) : Math.max(0, round.left - WRONG_PENALTY_SECONDS);
  const next = { ...round, asked: round.asked + 1, left: timed ? seconds : round.left - 1 };
  if (!isRight) {
    return { ...next, phase: 'correcting', combo: 0, missed: missed.includes(card.word) ? missed : [...missed, card.word] };
  }
  const combo = round.combo + 1;
  return goOn({ ...next, right: round.right + 1, combo, maxCombo: Math.max(round.maxCombo, combo) }, deal);
}

/** On from a correction or a pause. The card that was up is not asked again: there was time to look it up. */
export function proceed(round: Round, deal: () => CardState): Round {
  return round.phase === 'correcting' || round.phase === 'paused' ? goOn(round, deal) : round;
}

/** The app was left. Without a clock there is nothing to stop. */
export function pause(round: Round): Round {
  return round.timed && round.phase !== 'over' ? { ...round, phase: 'paused' } : round;
}

/** The learner closes the round before it is over. */
export function stop(round: Round): Round {
  return round.phase === 'over' ? round : end(round, 'left');
}
