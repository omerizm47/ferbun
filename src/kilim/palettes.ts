import { DYE, Dye } from '../theme';
import type { Slot } from './motifs';

/** Dyes for one band: its ground plus the four slots of a motif. */
export type Palette = Record<Slot | 'field', Dye>;

/**
 * One set of dyes per unit, by its number, so that no two bands that hang side
 * by side share a ground. Within a band, colours that touch are always clearly
 * lighter or darker than each other: red beside green would shimmer and tire the
 * eyes. The bright orange is only ever a speck here, because on the page around
 * the rug it means "tap here".
 */
export const PALETTES: Palette[] = [
  { field: 'madder', gap: 'saffron', med: 'walnut', fig: 'wool', eye: 'fire' },
  { field: 'green', gap: 'wool', med: 'saffron', fig: 'walnut', eye: 'madder' },
  { field: 'walnut', gap: 'madder', med: 'rust', fig: 'wool', eye: 'walnut' },
  { field: 'saffron', gap: 'madder', med: 'madder', fig: 'wool', eye: 'walnut' },
  { field: 'wool', gap: 'green', med: 'green', fig: 'wool', eye: 'saffron' },
  { field: 'plum', gap: 'saffron', med: 'walnut', fig: 'saffron', eye: 'fire' },
  { field: 'teal', gap: 'wool', med: 'walnut', fig: 'wool', eye: 'saffron' },
  { field: 'rust', gap: 'walnut', med: 'saffron', fig: 'madder', eye: 'walnut' },
  { field: 'indigo', gap: 'wool', med: 'walnut', fig: 'wool', eye: 'saffron' },
  { field: 'madder', gap: 'walnut', med: 'saffron', fig: 'green', eye: 'madder' },
  // The units added later hang between the ones above.
  { field: 'saffron', gap: 'walnut', med: 'green', fig: 'wool', eye: 'madder' },
  { field: 'madder', gap: 'walnut', med: 'wool', fig: 'indigo', eye: 'saffron' },
  { field: 'indigo', gap: 'wool', med: 'saffron', fig: 'madder', eye: 'wool' },
  { field: 'green', gap: 'saffron', med: 'walnut', fig: 'saffron', eye: 'madder' },
  { field: 'saffron', gap: 'walnut', med: 'indigo', fig: 'wool', eye: 'saffron' },
  { field: 'wool', gap: 'walnut', med: 'walnut', fig: 'saffron', eye: 'fire' },
];

export const palette = (index: number): Palette => PALETTES[((index % PALETTES.length) + PALETTES.length) % PALETTES.length];

const PALE: Dye[] = ['saffron', 'wool', 'camel'];
/** Lettering that reads on a dyed ground. */
export const onDye = (dye: Dye): string => (PALE.includes(dye) ? DYE.walnut : DYE.wool);

/** The thread around the motif of a perfect lesson. */
export const threadDye = (p: Palette): string => (p.med === 'saffron' ? DYE.madder : DYE.saffron);

/** Grounds a learner can sign with. The hex is what is stored, so it must stay stable. */
export const SIGN_DYES: Dye[] = ['fire', 'madder', 'saffron', 'green', 'teal', 'indigo', 'plum', 'rust'];

// Colours saved by other versions of the app, each matched to its nearest dye:
// first the ones before the kilim, then the ones of version 1.5.4's blue palette.
const SAVED_SIGN: Record<string, Dye> = {
  '#D62B1F': 'madder', '#1F8A4C': 'green', '#F5C518': 'saffron',
  '#AE2A2F': 'madder', '#27348B': 'indigo', '#521E44': 'plum', '#22694F': 'green', '#1A6E7A': 'teal', '#E0728C': 'rust', '#F2B02E': 'saffron', '#1B2260': 'indigo',
};

export function signDye(stored: string): Dye {
  const hex = stored.toUpperCase();
  return SIGN_DYES.find((d) => DYE[d].toUpperCase() === hex) ?? SAVED_SIGN[hex] ?? 'fire';
}

/** A medallion in the learner's own ground colour. */
export function signPalette(dye: Dye): Palette {
  const pale = PALE.includes(dye);
  return { field: dye, gap: dye, med: dye, fig: pale ? 'walnut' : 'wool', eye: pale ? 'madder' : dye === 'fire' ? 'walnut' : 'saffron' };
}
