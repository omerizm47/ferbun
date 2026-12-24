import type { Story } from '../data/stories';
import { MotifName, STORY_MOTIF, unitMotif } from './motifs';
import { Palette, palette } from './palettes';

/** A story's cover: a figure that fits its subject, in dyes that change down the shelf. */
export function storyCover(story: Story, position: number): { motif: MotifName; dyes: Palette } {
  return { motif: STORY_MOTIF[story.icon] ?? unitMotif(position), dyes: palette(position * 3 + 1) };
}
