import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useColors } from '../../theme/themeContext';

/** Progress along a thread, for runs too long to count in lozenges. The end rides on the tip. */
export default function Thread({ value, label, color, duration = 260, end }: { value: number; label: string; color?: string; duration?: number; end?: React.ReactNode }) {
  const c = useColors();
  const at = Math.max(0, Math.min(1, value));
  const x = useSharedValue(at);
  useEffect(() => { x.value = withTiming(at, { duration, easing: Easing.linear }); }, [at, duration, x]);
  const fill = useAnimatedStyle(() => ({ width: `${x.value * 100}%` }));
  const tip = useAnimatedStyle(() => ({ left: `${x.value * 100}%` }));
  return (
    <View style={s.box} accessible accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max: 100, now: Math.round(at * 100) }}>
      <View style={[s.line, { backgroundColor: c.line }]} />
      <Animated.View style={[s.line, { backgroundColor: color ?? c.ink }, fill]} />
      <Animated.View style={[s.tip, tip]}>{end ?? <View style={[s.knot, { backgroundColor: color ?? c.ink }]} />}</Animated.View>
    </View>
  );
}

const s = StyleSheet.create({
  box: { flex: 1, height: 30, justifyContent: 'center' },
  line: { position: 'absolute', left: 0, height: 4, width: '100%' },
  tip: { position: 'absolute', width: 0, height: 30, alignItems: 'center', justifyContent: 'center', overflow: 'visible' },
  knot: { width: 12, height: 12, transform: [{ rotate: '45deg' }] },
});
