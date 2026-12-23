import React, { useEffect } from 'react';
import { View, StyleSheet, ViewStyle, StyleProp } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming, Easing } from 'react-native-reanimated';
import { RADIUS } from '../../theme';
import { useColors } from '../../theme/ThemeProvider';
import { useT } from '../../i18n/LanguageProvider';

interface AnimatedProgressBarProps {
  /** Progress from 0 to 1. */
  progress: number;
  height?: number;
  trackColor?: string;
  fillColor?: string;
  style?: StyleProp<ViewStyle>;
  /** Minimum visible fill fraction so an empty bar still hints at a start. */
  minFill?: number;
  /** Spoken name, e.g. "Daily goal". Defaults to "Progress". */
  accessibilityLabel?: string;
  /** Spoken value where a count says more than a percentage, e.g. "3 / 11". */
  valueText?: string;
}

/** Progress bar whose fill width animates smoothly when `progress` changes. */
export default function AnimatedProgressBar({
  progress,
  height = 10,
  trackColor,
  fillColor,
  style,
  minFill = 0,
  accessibilityLabel,
  valueText,
}: AnimatedProgressBarProps) {
  const c = useColors();
  const t = useT();
  const track = trackColor ?? c.gray[200];
  const fill = fillColor ?? c.fire[500];
  const clamped = Math.max(minFill, Math.min(1, progress));
  // The spoken value is the real one, without the sliver minFill draws.
  const percent = Math.round(Math.max(0, Math.min(1, progress)) * 100);
  const width = useSharedValue(clamped);

  useEffect(() => {
    width.value = withTiming(clamped, { duration: 420, easing: Easing.out(Easing.cubic) });
  }, [clamped, width]);

  const animatedStyle = useAnimatedStyle(() => ({ width: `${width.value * 100}%` }));

  return (
    <View
      style={[styles.track, { height, backgroundColor: track, borderRadius: height / 2 }, style]}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel ?? t.common.progressA11y}
      accessibilityValue={{ min: 0, max: 100, now: percent, text: valueText }}
    >
      <Animated.View style={[styles.fill, { backgroundColor: fill, borderRadius: height / 2 }, animatedStyle]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { overflow: 'hidden', width: '100%' },
  fill: { height: '100%', borderRadius: RADIUS.full },
});
