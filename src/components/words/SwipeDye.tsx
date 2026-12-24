import React from 'react';
import { StyleSheet } from 'react-native';
import Animated, { SharedValue, interpolate, useAnimatedStyle } from 'react-native-reanimated';
import { useColors } from '../../theme/themeContext';
import Txt from '../ui/Txt';

/** How far a card has to be pulled before letting go counts as an answer. */
export const PULL = 110;

/**
 * The answer a swipe is heading for: its dye runs across the card as it is
 * pulled, and has covered it exactly when letting go would count.
 */
export default function SwipeDye({ x, toward, label, width }: { x: SharedValue<number>; toward: 'left' | 'right'; label: string; width: number }) {
  const c = useColors();
  const side = toward === 'right' ? 1 : -1;
  const [ground, ink] = side === 1 ? [c.rightWash, c.rightInk] : [c.wrongWash, c.wrongInk];
  const away = width + 8;
  // A thread along the leading edge, for when the card was dyed the same colour.
  const edge = side === 1 ? { borderRightWidth: 4 } : { borderLeftWidth: 4 };
  const dye = useAnimatedStyle(() => ({ transform: [{ translateX: -side * interpolate(x.value * side, [12, PULL], [away, 0], 'clamp') }] }));
  // The words stay where they are on the card and are uncovered by the edge passing over them.
  const words = useAnimatedStyle(() => ({ transform: [{ translateX: side * interpolate(x.value * side, [12, PULL], [away, 0], 'clamp') }] }));
  return (
    <Animated.View pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={[s.dye, edge, { backgroundColor: ground, borderColor: ink }, dye]}>
      <Animated.View style={[s.words, words]}><Txt v="lead" color={ink} center style={s.label}>{label}</Txt></Animated.View>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  dye: { ...StyleSheet.absoluteFillObject, overflow: 'hidden' },
  words: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  label: { fontSize: 32, lineHeight: 42 },
});
