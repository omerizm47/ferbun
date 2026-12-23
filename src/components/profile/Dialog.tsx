import React, { useMemo } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FONT_SIZE, RADIUS, SHADOWS, SPACING, ThemeColors } from '../../theme';
import { useColors } from '../../theme/ThemeProvider';
import { useT } from '../../i18n/LanguageProvider';
import ModalBackdrop from '../ui/ModalBackdrop';

interface Props {
  visible: boolean;
  onClose: () => void;
  /** A tap outside, when that should do something else than close. */
  onTapOutside?: () => void;
  confirmLabel: string;
  onConfirm: () => void;
  /** Fill and label of the confirm button; ember by default. */
  confirmColors?: { fill: string; on: string };
  children: React.ReactNode;
}

/**
 * A question or a small form in a card over the screen, with Cancel and one
 * other button. The buttons stay put while a long text scrolls above them.
 */
export default function Dialog({ visible, onClose, onTapOutside = onClose, confirmLabel, onConfirm, confirmColors, children }: Props) {
  const c = useColors();
  const t = useT();
  const insets = useSafeAreaInsets();
  const s = useMemo(() => makeStyles(c), [c]);
  const { fill, on } = confirmColors ?? { fill: c.fireSolid, on: c.onAccent };
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView style={s.fill} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={[s.overlay, { paddingTop: insets.top + SPACING.md, paddingBottom: insets.bottom + SPACING.md }]}>
          <ModalBackdrop onPress={onTapOutside} />
          <View style={s.card} accessibilityViewIsModal onAccessibilityEscape={onClose}>
            <ScrollView style={s.body} keyboardShouldPersistTaps="handled" alwaysBounceVertical={false}>
              {children}
            </ScrollView>
            <View style={s.actions}>
              <Pressable style={s.button} onPress={onClose} accessibilityRole="button">
                <Text style={s.cancelText}>{t.common.cancel}</Text>
              </Pressable>
              <Pressable style={[s.button, { backgroundColor: fill }]} onPress={onConfirm} accessibilityRole="button">
                <Text style={[s.confirmText, { color: on }]}>{confirmLabel}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  fill: { flex: 1 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', paddingHorizontal: SPACING.lg },
  card: { backgroundColor: c.white, borderRadius: RADIUS.lg, padding: SPACING.lg, flexShrink: 1, ...SHADOWS.lg },
  body: { flexGrow: 0, flexShrink: 1 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: SPACING.sm, marginTop: SPACING.md },
  button: { minHeight: 44, justifyContent: 'center', paddingVertical: SPACING.sm, paddingHorizontal: SPACING.lg, borderRadius: RADIUS.md },
  cancelText: { fontSize: FONT_SIZE.md, fontWeight: '600', color: c.gray[500] },
  confirmText: { fontSize: FONT_SIZE.md, fontWeight: '700' },
});
