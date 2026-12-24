// Fêrbûn: colours, type and the numbers the learning loop runs on.

import type { TextStyle } from 'react-native';

/** The yarns of the rug, which are the colours Fêrbûn has always had. The same in light and dark: yarn does not change colour at night. */
export const DYE = {
  /** The orange of the icon. */
  fire: '#E85D00',
  madder: '#A81E2E',
  saffron: '#E0A030',
  /** The yellow of the sun. Only ever on the orange, where the saffron would be lost. */
  sun: '#F5C518',
  green: '#15803D',
  teal: '#0F766E',
  indigo: '#3B6EA5',
  plum: '#7A3B5E',
  rust: '#9A3B00',
  /** The darkest one, for the ground behind light figures. */
  walnut: '#3D1700',
  wool: '#FFF3D6',
  camel: '#C0862E',
} as const;

export type Dye = keyof typeof DYE;

export const lightColors = {
  wall: '#FFFDF7',
  /** Cards, fields and answer rows that lie on the wall. */
  raised: '#FFFFFF',
  ink: '#0F172A',
  ink2: '#475569',
  line: '#D8D0C5',
  /** Bare threads on the hanging kilim, and the outline of a motif not woven yet: undyed wool. */
  warp: '#E5E0D8',
  cartoon: '#8F8678',
  /** A lit flame, and the small mark on whatever is chosen or switched on. */
  count: DYE.fire as string,
  /** Orange, filled in, means "tap here". One button per screen, and no other surface. */
  action: DYE.fire as string,
  /** White on this orange can only be read when it is large: 19 points and bold, or more. */
  onAction: '#FFFFFF',
  /** Chosen or switched on: the same orange, but pale, so it never looks like the button. */
  block: '#FFECD4',
  onBlock: DYE.rust as string,
  right: DYE.green as string,
  rightInk: DYE.green as string,
  rightWash: '#DCFCE7',
  wrong: '#D62B1F',
  wrongInk: '#C62828',
  wrongWash: '#FEE2E2',
  onVerdict: '#FFFFFF',
  scrim: 'rgba(15,23,42,0.5)',
};

export type ThemeColors = typeof lightColors;

// Warm charcoal, the way embers leave a room.
export const darkColors: ThemeColors = {
  wall: '#16130F',
  raised: '#221E1A',
  ink: '#F5EFE7',
  ink2: '#C9C0B5',
  line: '#3F392F',
  warp: '#3F392F',
  cartoon: '#8A8175',
  count: '#FF7A15',
  action: DYE.fire,
  onAction: '#FFFFFF',
  block: '#4A3520',
  onBlock: '#FFB86C',
  right: DYE.green,
  rightInk: '#86EFAC',
  rightWash: '#1C3325',
  wrong: '#D62B1F',
  wrongInk: '#FCA5A5',
  wrongWash: '#3A1D1A',
  onVerdict: '#FFFFFF',
  scrim: 'rgba(0,0,0,0.65)',
};

/** Weight is always a font file, never fontWeight: a faked bold smears ê into e. */
export const FONT = {
  /** Cut from cloth. Kurdish headlines, numbers and names. */
  kilim: 'FerbunKilim',
  text: 'FerbunKufam-Medium',
  bold: 'FerbunKufam-Bold',
} as const;

export const TYPE = {
  title: { fontFamily: FONT.kilim, fontSize: 40, lineHeight: 49 },
  heading: { fontFamily: FONT.kilim, fontSize: 30, lineHeight: 37 },
  band: { fontFamily: FONT.kilim, fontSize: 23, lineHeight: 29 },
  lead: { fontFamily: FONT.bold, fontSize: 22, lineHeight: 31 },
  strong: { fontFamily: FONT.bold, fontSize: 17, lineHeight: 24 },
  body: { fontFamily: FONT.text, fontSize: 16, lineHeight: 24 },
  small: { fontFamily: FONT.text, fontSize: 14, lineHeight: 20 },
  smallStrong: { fontFamily: FONT.bold, fontSize: 14, lineHeight: 20 },
  tiny: { fontFamily: FONT.text, fontSize: 12, lineHeight: 16 },
} as const satisfies Record<string, TextStyle>;

export type TypeName = keyof typeof TYPE;

/** Shared by every text field: fields show focus with their own border, so the browser's ring is left out. */
export const FIELD = { includeFontPadding: false, outlineStyle: 'solid', outlineWidth: 0 } as const satisfies TextStyle;

/** Side margin of every screen. */
export const GUTTER = 20;
/** Content never grows wider than this; on a tablet the cloth hangs in the middle of the wall. */
export const MAX_WIDTH = 600;

// Days in a row, and the fire they feed.
export const STREAK_LEVELS = {
  CANDLE: { min: 0, max: 2, label: 'Candle' },
  SPARK: { min: 3, max: 6, label: 'Spark' },
  CAMPFIRE: { min: 7, max: 13, label: 'Campfire' },
  BONFIRE: { min: 14, max: 29, label: 'Bonfire' },
  NEWROZ: { min: 30, max: Infinity, label: 'Newroz Fire' },
};

// What practice pays, in points.
export const XP_PER_LESSON = 10;
export const XP_PER_PERFECT_LESSON = 15;
export const XP_PER_LEVEL = 100;
/** A word that was new or due and got an answer. */
export const XP_PER_REVIEWED_WORD = 1;
/** Doing a finished lesson again, once a day. */
export const XP_PER_LESSON_REPLAY = 5;
/** The first word marathon of a day that counts. */
export const XP_PER_RAPID_FIRE = 5;
/** Right answers a word marathon takes to count as practice. */
export const RAPID_FIRE_MIN_RIGHT = 5;
/** Cards in one sitting of a review. A longer pile is offered in turns. */
export const REVIEW_SESSION_SIZE = 20;

// Daily goals to choose from. A lesson pays about 10, so 20 is a couple of
// lessons, 50 the default and 200 a committed pace.
export const DAILY_GOAL_OPTIONS = [20, 50, 100, 150, 200] as const;
export const DEFAULT_DAILY_GOAL_XP = 50;

// Reminder times to choose from (local hour, 24h). A short list needs no date
// picker, so it works the same on iOS and Android.
export const REMINDER_TIME_OPTIONS: { hour: number; label: string }[] = [
  { hour: 8, label: '08:00' },
  { hour: 12, label: '12:00' },
  { hour: 18, label: '18:00' },
  { hour: 21, label: '21:00' },
];
export const DEFAULT_REMINDER_HOUR = 18;
