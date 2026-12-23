import type { VocabMastery } from '../../data/types';
import type { ThemeColors } from '../../theme';
import type { UiStrings } from '../../i18n/types';

/** How far a word has come, in the steps the filter chips and the detail sheet name. */
export type Stage = 'not_studied' | 'learning' | 'familiar' | 'mastered';

export function stageOf(mastery: VocabMastery | undefined): Stage {
  if (!mastery) return 'not_studied';
  if (mastery.masteryLevel >= 4) return 'mastered';
  return mastery.masteryLevel >= 2 ? 'familiar' : 'learning';
}

export function stageLabel(stage: Stage, t: UiStrings): string {
  switch (stage) {
    case 'learning': return t.vocab.filterLearning;
    case 'familiar': return t.vocab.filterFamiliar;
    case 'mastered': return t.vocab.filterMastered;
    default: return t.vocab.filterNotStudied;
  }
}

/** Colour of the stage dot. It only ever stands beside the label. */
export function stageColor(stage: Stage, c: ThemeColors): string {
  switch (stage) {
    case 'learning': return c.fire[500];
    case 'familiar': return c.warning;
    case 'mastered': return c.kurdish[500];
    default: return c.gray[300];
  }
}
