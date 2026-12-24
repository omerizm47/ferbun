import React, { useEffect } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GUTTER, MAX_WIDTH } from '../../theme';
import { useColors } from '../../theme/themeContext';
import { useT } from '../../i18n/LanguageProvider';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import AboveKeyboard from './AboveKeyboard';

/** A cloth pulled up from the bottom edge. Tap outside, or go back, to let it drop. */
export default function Sheet({ open, onClose, header, children, footer }: {
  open: boolean;
  onClose: () => void;
  /** Full-bleed content above the padding, such as a woven band. */
  header?: React.ReactNode;
  children: React.ReactNode;
  /** Stays in place while the content scrolls. */
  footer?: React.ReactNode;
}) {
  const c = useColors();
  const t = useT();
  const insets = useSafeAreaInsets();
  const still = useReducedMotion();
  const { height } = useWindowDimensions();
  // The sheet only starts a little low, so even an animation that never ran
  // would leave it in reach and not beyond the edge of the screen.
  const low = useSharedValue(0);
  useEffect(() => {
    if (!open || still) { low.value = 0; return; }
    low.value = 64;
    low.value = withTiming(0, { duration: 240, easing: Easing.out(Easing.cubic) });
  }, [open, still, low]);
  const rise = useAnimatedStyle(() => ({ transform: [{ translateY: low.value }] }));

  return (
    <Modal visible={open} transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      {/* Modal as a whole, scrim included: VoiceOver hides everything beside a modal view, and the scrim is a way out. */}
      <AboveKeyboard style={s.root} accessibilityViewIsModal onAccessibilityEscape={onClose}>
        <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: c.scrim }]} onPress={onClose} accessibilityRole="button" accessibilityLabel={t.common.close} />
        <Animated.View style={[s.sheet, { backgroundColor: c.wall, maxHeight: height * 0.88, marginTop: insets.top + 12 }, rise]}>
          {header}
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: GUTTER, paddingTop: 20, paddingBottom: footer ? 8 : insets.bottom + 20 }}>
            {children}
          </ScrollView>
          {footer ? <View style={{ paddingHorizontal: GUTTER, paddingTop: 10, paddingBottom: insets.bottom + 14 }}>{footer}</View> : null}
        </Animated.View>
      </AboveKeyboard>
    </Modal>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  // Shrinks when the keyboard takes room, so the field and the button both stay in view.
  sheet: { width: '100%', maxWidth: MAX_WIDTH, flexShrink: 1, overflow: 'hidden' },
});
