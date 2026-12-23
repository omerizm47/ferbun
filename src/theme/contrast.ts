/**
 * Contrast maths for colours that come from data rather than from the palette:
 * story and theme accents, course colours, badge colours, the avatar colour.
 * Palette tokens are checked once, in __tests__/contrast.test.ts, and need none
 * of this at run time. Everything here takes and returns '#RRGGBB'.
 */

/** Minimum ratio for normal text, and for large text or an icon (WCAG AA). */
export const TEXT_CONTRAST = 4.5;
export const LARGE_CONTRAST = 3;

/** The dark label used where white cannot be read. Same charcoal as the dark-mode card. */
const DARK_INK = '#221E1A';

function channels(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
}

const toHex = (rgb: number[]): string =>
  `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase()}`;

function luminance(hex: string): number {
  const [r, g, b] = channels(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio of two colours, from 1 to 21. */
export function contrastRatio(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** `top` drawn over `under` at the given opacity. */
export function blend(top: string, under: string, opacity: number): string {
  const a = channels(top);
  const b = channels(under);
  return toHex(a.map((v, i) => v * opacity + b[i] * (1 - opacity)));
}

/**
 * The colour itself when it can be read against `against`, else the nearest
 * lighter or darker shade of it that can. Use it for accent text on a surface,
 * and for a fill that will carry a white icon or label.
 */
export function legibleOn(color: string, against: string, min: number = TEXT_CONTRAST): string {
  if (contrastRatio(color, against) >= min) return color;
  const toward = luminance(against) > 0.18 ? '#000000' : '#FFFFFF';
  for (let amount = 0.04; amount < 1; amount += 0.04) {
    const shade = blend(toward, color, amount);
    if (contrastRatio(shade, against) >= min) return shade;
  }
  return toward;
}

/**
 * A solid fill in a data colour together with a label colour that can be read
 * on it. Most colours keep a white label, deepened a little where white falls
 * just short. Light ones such as Sun Gold would have to turn brown for that, so
 * they keep their colour and take a dark label.
 */
export function solidPair(color: string): { fill: string; on: string } {
  if (contrastRatio('#FFFFFF', color) < LARGE_CONTRAST) return { fill: color, on: DARK_INK };
  return { fill: legibleOn(color, '#FFFFFF'), on: '#FFFFFF' };
}
