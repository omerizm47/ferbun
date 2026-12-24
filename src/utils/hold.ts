/** How firmly a word is held: 0 not met, 1 learning, 2 familiar, 3 mastered. */
export type Hold = 0 | 1 | 2 | 3;

export function holdOf(masteryLevel: number | undefined): Hold {
  if (masteryLevel === undefined) return 0;
  return masteryLevel >= 4 ? 3 : masteryLevel >= 2 ? 2 : 1;
}
