import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { FONT_SIZE } from '../../theme';
import { useColors } from '../../theme/ThemeProvider';

interface Props {
  label: string;
  /** Said by a screen reader where the label alone does not tell what opens. */
  accessibilityLabel?: string;
  onPress: () => void;
}

/** A line of small print that opens a page. Tall enough for a finger. */
export default function TextLink({ label, accessibilityLabel, onPress }: Props) {
  const c = useColors();
  return (
    <Pressable onPress={onPress} style={styles.link} accessibilityRole="link" accessibilityLabel={accessibilityLabel ?? label}>
      <Text style={[styles.text, { color: c.gray[600] }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  link: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  text: { fontSize: FONT_SIZE.xs, textDecorationLine: 'underline' },
});
