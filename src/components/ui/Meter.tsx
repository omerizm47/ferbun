import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { useColors } from '../../theme/themeContext';

/** How far along something is, small enough to stand in a line. The line around it says it in words. */
export default function Meter({ value, style }: { value: number; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  return (
    <View style={[s.track, { backgroundColor: c.line }, style]}>
      <View style={[s.fill, { backgroundColor: c.rightInk, width: `${Math.round(Math.max(0, Math.min(1, value)) * 100)}%` }]} />
    </View>
  );
}

const s = StyleSheet.create({
  track: { width: 44, height: 6 },
  fill: { height: '100%' },
});
