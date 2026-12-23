import React, { useMemo } from 'react';
import { Modal, View, Text, ScrollView, StyleSheet } from 'react-native';
import { SPACING, RADIUS, FONT_SIZE, SHADOWS, ThemeColors } from '../../theme';
import { useColors } from '../../theme/ThemeProvider';
import { useLang } from '../../i18n/LanguageProvider';
import { unitTitle } from '../../i18n/content';
import type { Unit } from '../../data/types';
import Button from '../ui/Button';
import ModalBackdrop from '../ui/ModalBackdrop';
import { lockText } from './UnitCard';

interface Props {
  /** The locked unit that was tapped and the one that opens it; the dialog is open while there is one. */
  locked: { unit: Unit; lock: Unit } | null;
  /** The unit to go to now. */
  goTo?: Unit;
  onGo: () => void;
  onClose: () => void;
}

/** Says what opens a locked unit, and leads there or to the unit that is next on the way. */
export default function LockedUnitDialog({ locked, goTo, onGo, onClose }: Props) {
  const c = useColors();
  const { t, lang } = useLang();
  const s = useMemo(() => makeStyles(c), [c]);
  if (!locked) return null;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={s.overlay}>
        <ModalBackdrop onPress={onClose} />
        <View style={s.card} accessibilityViewIsModal onAccessibilityEscape={onClose}>
          <ScrollView alwaysBounceVertical={false} style={s.body}>
            <Text style={s.title} accessibilityRole="header">{unitTitle(locked.unit, lang)}</Text>
            <Text style={s.text}>{lockText(locked.lock, t, lang)}</Text>
          </ScrollView>
          {goTo ? <Button label={t.home.goToUnit(unitTitle(goTo, lang))} onPress={onGo} /> : null}
          <Button label={t.common.close} onPress={onClose} variant="ghost" color={c.gray[600]} haptic={false} />
        </View>
      </View>
    </Modal>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'center', padding: SPACING.lg, backgroundColor: 'rgba(2,6,23,0.6)' },
  card: { flexShrink: 1, width: '100%', maxWidth: 440, alignSelf: 'center', backgroundColor: c.white, borderRadius: RADIUS.lg, padding: SPACING.lg, gap: SPACING.sm, ...SHADOWS.lg },
  body: { flexGrow: 0, marginBottom: SPACING.sm },
  title: { fontSize: FONT_SIZE.xl, fontWeight: '800', color: c.midnight[800] },
  text: { fontSize: FONT_SIZE.md, lineHeight: 24, color: c.gray[600], marginTop: SPACING.sm },
});
