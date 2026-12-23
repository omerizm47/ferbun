import React, { useEffect } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useReducedMotion } from '../../hooks/useReducedMotion';

interface Props {
  turned: boolean;
  onTurn: () => void;
  front: React.ReactNode;
  back: React.ReactNode;
  /** Spoken for the face that is up. The card is one element to a screen reader, whatever is on it. */
  accessibilityLabel: string;
  accessibilityHint: string;
}

/** A card with two faces that turns over when tapped. */
export default function FlipCard({ turned, onTurn, front, back, accessibilityLabel, accessibilityHint }: Props) {
  const reducedMotion = useReducedMotion();
  const spin = useSharedValue(turned ? 1 : 0);

  useEffect(() => {
    spin.value = withTiming(turned ? 1 : 0, { duration: reducedMotion ? 0 : 420 });
  }, [turned, reducedMotion, spin]);

  const frontStyle = useAnimatedStyle(() => ({
    transform: [{ perspective: 1000 }, { rotateY: `${interpolate(spin.value, [0, 1], [0, 180])}deg` }],
  }));
  const backStyle = useAnimatedStyle(() => ({
    transform: [{ perspective: 1000 }, { rotateY: `${interpolate(spin.value, [0, 1], [180, 360])}deg` }],
  }));

  return (
    <Pressable
      style={styles.fill}
      onPress={onTurn}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
    >
      {/* The face that is away must not catch the finger that scrolls the other one. */}
      <Animated.View style={[styles.face, frontStyle]} pointerEvents={turned ? 'none' : 'auto'}>{front}</Animated.View>
      <Animated.View style={[styles.face, backStyle]} pointerEvents={turned ? 'auto' : 'none'}>{back}</Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  face: { ...StyleSheet.absoluteFillObject, backfaceVisibility: 'hidden' },
});
