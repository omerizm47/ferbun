import React from 'react';
import { View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { DYE } from '../../theme';
import { useColors, useTheme } from '../../theme/themeContext';
import type { CellState } from '../../kilim/loom';
import { CELL_H, CELL_W, MOTIFS, MotifName, poly, threadFor } from '../../kilim/motifs';
import { Palette, threadDye } from '../../kilim/palettes';
import Motif, { useMotifInk } from './Motif';

export type { CellState } from '../../kilim/loom';

const WARP_GAP = 4;

/** Slide a path sideways by whole cells and join the copies, so a band costs one path per dye. */
const spreadCache = new Map<string, string>();
function spread(d: string, columns: number[]): string {
  const key = `${columns.join()}|${d}`;
  let out = spreadCache.get(key);
  if (out === undefined) {
    out = columns.map((col) => (col === 0 ? d : d.replace(/([ML])(-?[\d.]+)/g, (_, cmd: string, x: string) => cmd + Math.round((Number(x) + col * CELL_W) * 100) / 100))).join('');
    spreadCache.set(key, out);
  }
  return out;
}

/** Neighbouring columns become one rectangle; separate ones would show a hairline between them. */
function ground(columns: number[]): string {
  const runs: [number, number][] = [];
  for (const col of columns) {
    const last = runs[runs.length - 1];
    if (last && last[1] === col) last[1] = col + 1;
    else runs.push([col, col + 1]);
  }
  return runs.map(([a, b]) => poly([[a * CELL_W, 0], [b * CELL_W, 0], [b * CELL_W, CELL_H], [a * CELL_W, CELL_H]])).join('');
}

function threads(columns: number[], height: number): string {
  let d = '';
  for (const col of columns) {
    for (let x = WARP_GAP / 2; x < CELL_W; x += WARP_GAP) d += `M${Math.round((col * CELL_W + x) * 100) / 100} 0V${height}`;
  }
  return d;
}

export const bandHeight = (width: number, cells = 4) => Math.round((width * CELL_H) / (cells * CELL_W));

interface BandProps {
  motif: MotifName;
  palette: Palette;
  cells: CellState[];
  width: number;
  /** Bare cells are threads only, with no drawing in them: for the small bands of the hanging kilim. */
  plain?: boolean;
}

/** One unit of the course as a woven band: a motif per lesson, only its outline where nothing is woven yet. */
function Band({ motif, palette, cells, width, plain }: BandProps) {
  const c = useColors();
  const woven = useMotifInk(palette, 'woven');
  const bare = useMotifInk(palette, 'bare');
  const height = bandHeight(width, cells.length);
  const at = (...states: CellState[]) => cells.flatMap((s, i) => (states.includes(s) ? [i] : []));
  const done = at('woven', 'perfect'), perfect = at('perfect'), open = at('next', 'bare'), waiting = at('bare'), next = at('next')[0];
  const cellWidth = width / cells.length;

  return (
    <View style={{ width, height }}>
      <Svg width={width} height={height} viewBox={`0 0 ${cells.length * CELL_W} ${CELL_H}`} preserveAspectRatio="none">
        {plain && open.length > 0 && <Path d={threads(open, CELL_H)} stroke={c.warp} strokeWidth={0.5} />}
        {done.length > 0 && <Path d={ground(done)} fill={DYE[palette.field]} />}
        {done.length > 0 && MOTIFS[motif].map((s, i) => {
          const p = woven(s, i);
          return p && <Path key={i} d={spread(s.d, done)} fill={p.fill ?? 'none'} stroke={p.line} strokeWidth={p.width} strokeMiterlimit={8} />;
        })}
        {perfect.length > 0 && <Path d={spread(threadFor(motif), perfect)} fill="none" stroke={threadDye(palette)} strokeWidth={0.9} />}
        {!plain && waiting.length > 0 && MOTIFS[motif].map((s, i) => {
          const p = bare(s, i);
          return p && <Path key={i} d={spread(s.d, waiting)} fill={i === 1 ? c.wall : 'none'} stroke={p.line} strokeWidth={p.width} strokeMiterlimit={8} />;
        })}
      </Svg>
      {next !== undefined && (
        <View pointerEvents="none" style={{ position: 'absolute', left: next * cellWidth, top: 0 }}>
          <Motif name={motif} palette={palette} width={cellWidth} mode="next" />
        </View>
      )}
    </View>
  );
}
export default React.memo(Band);

/** Bare threads, for the parts of the cloth that carry no motif. Without a height it fills its parent. */
export const Warp = React.memo(function Warp({ width, height, cells = 4 }: { width: number; height?: number; cells?: number }) {
  const c = useColors();
  return (
    <Svg width={width} height={height ?? '100%'} viewBox={`0 0 ${cells * CELL_W} 10`} preserveAspectRatio="none">
      <Path d={threads(Array.from({ length: cells }, (_, i) => i), 10)} stroke={c.warp} strokeWidth={0.5} />
    </Svg>
  );
});

/** The narrow sawtooth that closes a finished band. */
export const Guard = React.memo(function Guard({ width, height = 10 }: { width: number; height?: number }) {
  const count = Math.max(4, Math.round(width / (height * 1.45)));
  const step = 100 / count;
  let d = '';
  for (let i = 0; i < count; i++) d += `M${(i * step).toFixed(3)} 10L${((i + 0.5) * step).toFixed(3)} 0L${((i + 1) * step).toFixed(3)} 10Z`;
  return (
    <Svg width={width} height={height} viewBox="0 0 100 10" preserveAspectRatio="none">
      <Rect x={0} y={0} width={100} height={10} fill={DYE.wool} />
      <Path d={d} fill={DYE.walnut} />
    </Svg>
  );
});

/** The warp ends, knotted in bunches where the cloth stops. */
export const Fringe = React.memo(function Fringe({ width, woven = false, height = 34 }: { width: number; woven?: boolean; height?: number }) {
  const { colors: c, scheme } = useTheme();
  const count = Math.max(6, Math.round(width / (height * 0.62)));
  const step = width / count;
  const knotY = height * 0.36, k = height * 0.12;
  let strands = '', knots = '';
  for (let i = 0; i < count; i++) {
    const x = (i + 0.5) * step;
    for (const side of [-0.36, -0.12, 0.12, 0.36]) strands += `M${(x + side * step).toFixed(1)} 0L${x.toFixed(1)} ${knotY.toFixed(1)}`;
    for (const side of [-0.2, 0, 0.2]) strands += `M${x.toFixed(1)} ${knotY.toFixed(1)}L${(x + side * step).toFixed(1)} ${height}`;
    knots += poly([[x - k, knotY], [x, knotY - k], [x + k, knotY], [x, knotY + k]]);
  }
  const dye = woven ? (scheme === 'dark' ? DYE.wool : DYE.camel) : c.cartoon;
  return (
    <Svg width={width} height={height}>
      <Path d={strands} stroke={dye} strokeWidth={Math.max(0.8, height * 0.042)} fill="none" />
      <Path d={knots} fill={dye} />
    </Svg>
  );
});
