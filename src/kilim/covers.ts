import type { Story } from '../data/stories';
import { MotifName, STORY_MOTIF, unitMotif } from './motifs';
import { Palette, palette } from './palettes';

/** A story's cover: a figure that fits its subject, in dyes that change down the shelf. */
export function storyCover(story: Story, position: number): { motif: MotifName; dyes: Palette } {
  return { motif: STORY_MOTIF[story.icon] ?? unitMotif(position), dyes: palette(position * 3 + 1) };
}

/** Rough reading time for a learner reading aloud (about 120 words a minute). */
export function readMinutes(story: Story): number {
  return Math.max(1, Math.round(story.paragraphs.reduce((n, p) => n + p.length, 0) / 120));
}
