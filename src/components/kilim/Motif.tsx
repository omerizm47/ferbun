import React from 'react';
import Svg, { Path } from 'react-native-svg';
import { DYE } from '../../theme';
import { useColors } from '../../theme/themeContext';
import { CELL_H, CELL_W, MOTIFS, MotifName, Shape } from '../../kilim/motifs';
import { Palette } from '../../kilim/palettes';

export type MotifMode = 'woven' | 'next' | 'bare';

interface Props {
  name: MotifName;
  width: number;
  palette: Palette;
  /** woven: in its dyes. next: drawn in ink, waiting to be woven. bare: only a faint drawing. */
  mode?: MotifMode;
}

/** The colour of one shape, or null when it is not drawn in this mode. */
export function useMotifInk(palette: Palette, mode: MotifMode): (s: Shape, index: number) => { fill?: string; line?: string; width?: number } | null {
  const c = useColors();
  return (s, index) => {
    if (mode !== 'woven') {
      const line = mode === 'next' ? { line: c.ink, width: 1.1 } : { line: c.cartoon, width: 0.5 };
      return (s.slot === 'med' && index === 1) || s.slot === 'fig' ? line : null;
    }
    const dye = DYE[palette[s.slot]];
    return s.stroke ? { line: dye, width: s.stroke } : { fill: dye };
  };
}

/** One motif on its own: a cover, a badge, the learner's mark. */
export default function Motif({ name, width, palette, mode = 'woven' }: Props) {
  // Alone on a dark page the darkest dye would be lost, so there the medallion takes the colour of its band.
  const ink = useMotifInk(palette.med === 'walnut' ? { ...palette, med: palette.field } : palette, mode);
  return (
    <Svg width={width} height={(width * CELL_H) / CELL_W} viewBox={`0 0 ${CELL_W} ${CELL_H}`}>
      {MOTIFS[name].map((s, i) => {
        const p = ink(s, i);
        // On its own a motif has no neighbours, so the triangles between medallions are left out.
        if (!p || s.slot === 'gap' && i === 0) return null;
        return <Path key={i} d={s.d} fill={p.fill ?? 'none'} stroke={p.line} strokeWidth={p.width} strokeMiterlimit={8} />;
      })}
    </Svg>
  );
}
