import { Exercise } from '../../data/types';
import { checkTypedAnswer } from '../../utils/answers';
import { shuffle } from '../../utils/shuffle';

/** One word_order tile. Two tiles may show the same word, so they go by id. */
export interface WordTile {
  id: number;
  text: string;
}

/**
 * True when the tiles, read in this order, make one of the accepted sentences.
 * Case and sentence punctuation are ignored, so a tile never has to give the
 * first or the last word away with a capital or a full stop.
 */
export function isAcceptedOrder(exercise: Exercise, words: string[]): boolean {
  return checkTypedAnswer(words.join(' '), exercise.correctAnswer, { strict: true });
}

/** The tiles in the order they are laid out: shuffled, but never into the answer itself. */
export function layOutTiles(exercise: Exercise): WordTile[] {
  const tiles = [...(exercise.words ?? []), ...(exercise.distractors ?? [])].map((text, id) => ({ id, text }));
  let laid = shuffle(tiles);
  for (let tries = 0; tries < 10 && isAcceptedOrder(exercise, laid.map((tile) => tile.text)); tries++) laid = shuffle(tiles);
  return laid;
}
