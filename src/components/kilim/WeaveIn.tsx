import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { DYE } from '../../theme';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { MotifName } from '../../kilim/motifs';
import { Palette } from '../../kilim/palettes';
import { haptics } from '../../utils/haptics';
import Band, { CellState, bandHeight } from './Band';

const ROWS = 14;
const DURATION = 1900;
const DELAY = 450;

/**
 * The moment a lesson becomes cloth: its motif is woven row by row while the
 * shuttle runs back and forth, with a tap in the hand for every second row.
 */
export default function WeaveIn({ motif, palette, cells, at, width, animate, silent }: {
  motif: MotifName;
  palette: Palette;
  cells: CellState[];
  at: number;
  width: number;
  animate: boolean;
  /** Leaves the phone still, for a moment nobody asked for. */
  silent?: boolean;
}) {
  const still = useReducedMotion();
  const moving = animate && !still;
  const row = useSharedValue(moving ? 0 : ROWS);
  const height = bandHeight(width, cells.length);
  const cell = width / cells.length;
  const step = height / ROWS;

  useEffect(() => {
    if (!moving) { row.value = ROWS; return; }
    row.value = withDelay(DELAY, withTiming(ROWS, { duration: DURATION, easing: Easing.linear }));
    if (silent) return;
    const beats = Array.from({ length: ROWS / 2 }, (_, i) => setTimeout(() => haptics.light(), DELAY + (i * 2 * DURATION) / ROWS));
    const last = setTimeout(() => haptics.success(), DELAY + DURATION);
    return () => { beats.forEach(clearTimeout); clearTimeout(last); };
  }, [moving, row, silent]);

  const cloth = useAnimatedStyle(() => ({ height: Math.min(height, Math.ceil(row.value) * step) }));
  const shuttle = useAnimatedStyle(() => {
    const pass = Math.floor(row.value), along = row.value - pass;
    return {
      opacity: row.value > 0 && row.value < ROWS ? 1 : 0,
      transform: [{ translateX: (pass % 2 === 0 ? along : 1 - along) * cell - 9 }, { translateY: Math.ceil(row.value) * step - 6 }],
    };
  });

  return (
    <View style={{ width, height }}>
      <Band motif={motif} palette={palette} width={width} cells={cells.map((state, i) => (i === at || state === 'next' ? 'bare' : state))} />
      {/* The window is half a point wider than the cell and shows its neighbours too, so no seam is left between them. */}
      <Animated.View style={[s.cloth, { left: at * cell - 0.5, width: cell + 1 }, cloth]} pointerEvents="none">
        <View style={{ marginLeft: 0.5 - at * cell, width }}>
          <Band motif={motif} palette={palette} width={width} cells={cells.map((state) => (state === 'next' ? 'bare' : state))} />
        </View>
      </Animated.View>
      <View style={[s.cell, { left: at * cell, width: cell, height }]} pointerEvents="none">
        <Animated.View style={[s.shuttle, shuttle]}>
          <Svg width={18} height={12} viewBox="0 0 18 12"><Path d="M0 6L9 0L18 6L9 12Z" fill={DYE.fire} /></Svg>
        </Animated.View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  cell: { position: 'absolute', top: 0 },
  cloth: { position: 'absolute', top: 0, overflow: 'hidden' },
  shuttle: { position: 'absolute', left: 0, top: 0 },
});
