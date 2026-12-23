import React from 'react';
import { LayoutChangeEvent, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SPACING } from '../../theme';
import { useColors } from '../../theme/ThemeProvider';

interface Props {
  onClose: () => void;
  closeLabel: string;
  onLayout?: (e: LayoutChangeEvent) => void;
  children?: React.ReactNode;
}

/** Top row of a lesson: the way out on the left, then whatever the step shows beside it. */
export default function LessonHeader({ onClose, closeLabel, onLayout, children }: Props) {
  const c = useColors();
  return (
    <View style={styles.header} onLayout={onLayout}>
      <TouchableOpacity onPress={onClose} style={styles.close} accessibilityRole="button" accessibilityLabel={closeLabel}>
        <Ionicons name="close" size={28} color={c.gray[600]} />
      </TouchableOpacity>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: SPACING.md,
    paddingTop: SPACING.sm, paddingBottom: SPACING.xs, gap: SPACING.sm,
  },
  close: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
});
