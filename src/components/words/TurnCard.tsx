import React, { useEffect } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useReducedMotion } from '../../hooks/useReducedMotion';

/** Two faces of one card. Tapping it turns it over. */
export default function TurnCard({ front, back, turned, onTurn, accessibilityLabel, accessibilityHint }: {
  front: React.ReactNode;
  back: React.ReactNode;
  turned: boolean;
  onTurn: () => void;
  accessibilityLabel: string;
  accessibilityHint: string;
}) {
  const still = useReducedMotion();
  const spin = useSharedValue(0);
  useEffect(() => { spin.value = withTiming(turned ? 1 : 0, { duration: still ? 0 : 380 }); }, [turned, still, spin]);
  // A face turned away is also made invisible: what scrolls inside it would otherwise shine through, mirrored.
  const frontStyle = useAnimatedStyle(() => ({ opacity: spin.value < 0.5 ? 1 : 0, transform: [{ perspective: 1600 }, { rotateY: `${interpolate(spin.value, [0, 1], [0, 180])}deg` }] }));
  const backStyle = useAnimatedStyle(() => ({ opacity: spin.value < 0.5 ? 0 : 1, transform: [{ perspective: 1600 }, { rotateY: `${interpolate(spin.value, [0, 1], [180, 360])}deg` }] }));
  return (
    <Pressable style={s.card} onPress={onTurn} accessibilityRole="button" accessibilityLabel={accessibilityLabel} accessibilityHint={accessibilityHint}>
      <Animated.View style={[s.face, frontStyle]}>{front}</Animated.View>
      <Animated.View style={[s.face, backStyle]}>{back}</Animated.View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  card: { flex: 1 },
  face: { ...StyleSheet.absoluteFillObject, backfaceVisibility: 'hidden' },
});
