import { darkColors, lightColors, ThemeColors } from '../src/theme';
import { blend, contrastRatio, LARGE_CONTRAST, legibleOn, solidPair, TEXT_CONTRAST } from '../src/theme/contrast';
import { ALL_BADGES } from '../src/data/badges';

describe('contrastRatio', () => {
  it('matches the WCAG reference values', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(contrastRatio('#FFFFFF', '#FFFFFF')).toBe(1);
    // #767676 is the lightest gray that passes on white, #777777 the first that fails.
    expect(contrastRatio('#767676', '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('#777777', '#FFFFFF')).toBeLessThan(4.5);
  });

  it('is the same whichever colour comes first', () => {
    expect(contrastRatio('#C44B00', '#FFF8F0')).toBe(contrastRatio('#FFF8F0', '#C44B00'));
  });
});

/** Text token → the surfaces it is drawn on. */
const textPairs = (c: ThemeColors): Record<string, [string, string[]]> => {
  const surfaces = [c.white, c.cream[50]];
  // The explanation box is a faint veil over whichever answer sheet it sits on.
  const veil = c.white === '#FFFFFF' ? (bg: string) => blend('#000000', bg, 0.04) : (bg: string) => blend('#FFFFFF', bg, 0.06);
  const sheets = [c.successBg, c.errorBg, c.fireSoft];
  return {
    'primary text': [c.midnight[800], [...surfaces, c.gray[50], c.gray[100], ...sheets]],
    'body text (gray 600)': [c.gray[600], [...surfaces, c.gray[50], ...sheets, ...sheets.map(veil)]],
    'secondary text (gray 500)': [c.gray[500], [...surfaces, c.gray[50], ...sheets]],
    'quiet text and placeholders (gray 400)': [c.gray[400], [...surfaces, c.gray[50], c.fireSoft]],
    'ember text': [c.fireText, [...surfaces, c.gray[50], c.fireSoft]],
    'success text': [c.successText, [c.white, c.cream[50], c.successBg, c.kurdishSoft]],
    'success label': [c.successTextDim, [c.white, c.successBg]],
    'error text': [c.error, [c.white, c.cream[50], c.errorBg]],
    'warning text': [c.warningText, [c.white, c.cream[50]]],
    'locked card text': [c.lockedText, [c.lockedBg]],
    'label on ember, success and error fills': [c.onAccent, [c.fireSolid, c.success, c.error]],
    'highlighted word': [c.highlightText, [c.highlightBg]],
    'header text': [c.onHeader, [...c.headerGradient]],
    'header captions': [c.onHeaderMuted, [...c.headerGradient]],
  };
};

describe.each([
  ['light', lightColors],
  ['dark', darkColors],
])('%s palette', (_name, c) => {
  it.each(Object.entries(textPairs(c)))('%s can be read on every surface it is used on', (_role, [text, surfaces]) => {
    const tooFaint = surfaces
      .map((surface) => ({ text, surface, ratio: contrastRatio(text, surface) }))
      .filter(({ ratio }) => ratio < TEXT_CONTRAST);
    expect(tooFaint).toEqual([]);
  });

  it('keeps the large ember headings (28px and up) visible', () => {
    for (const bg of [c.white, c.cream[50]]) expect(contrastRatio(c.fire[600], bg)).toBeGreaterThanOrEqual(LARGE_CONTRAST);
  });

  it('keeps the selected and answered option borders visible', () => {
    for (const [border, bg] of [[c.success, c.successBg], [c.error, c.errorBg], [c.success, c.white], [c.error, c.white]]) {
      expect(contrastRatio(border, bg)).toBeGreaterThanOrEqual(LARGE_CONTRAST);
    }
  });
});

describe('colours that come from data', () => {
  // The avatar colours a learner can pick in Profile.
  const avatarColors = ['#E85D00', '#D62B1F', '#1F8A4C', '#F5C518', '#3B6EA5', '#7A3B5E', '#9A3B00', '#0F766E'];

  it.each(avatarColors)('puts a readable label on the avatar colour %s', (color) => {
    const { fill, on } = solidPair(color);
    expect(contrastRatio(on, fill)).toBeGreaterThanOrEqual(TEXT_CONTRAST);
  });

  it('keeps Sun Gold gold, with a dark label', () => {
    expect(solidPair('#F5C518')).toEqual({ fill: '#F5C518', on: '#221E1A' });
  });

  it('leaves a colour alone when it can already be read', () => {
    expect(legibleOn('#9A3B00', '#FFFFFF')).toBe('#9A3B00');
    expect(solidPair('#9A3B00')).toEqual({ fill: '#9A3B00', on: '#FFFFFF' });
  });

  it('moves an accent toward the readable side of a light and a dark surface', () => {
    for (const surface of [lightColors.white, darkColors.white]) {
      expect(contrastRatio(legibleOn('#E85D00', surface), surface)).toBeGreaterThanOrEqual(TEXT_CONTRAST);
    }
  });

  it('gives every badge a tint its white motif and tick stand out on', () => {
    for (const { color } of ALL_BADGES) {
      expect(contrastRatio('#FFFFFF', legibleOn(color, '#FFFFFF', LARGE_CONTRAST))).toBeGreaterThanOrEqual(LARGE_CONTRAST);
    }
  });

  it('blends two colours by opacity', () => {
    expect(blend('#FFFFFF', '#000000', 0)).toBe('#000000');
    expect(blend('#FFFFFF', '#000000', 1)).toBe('#FFFFFF');
    expect(blend('#FFFFFF', '#000000', 0.5)).toBe('#808080');
  });
});
