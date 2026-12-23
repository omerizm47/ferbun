import React, { useMemo } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SPACING, RADIUS, FONT_SIZE, ThemeColors } from '../../theme';
import { useColors } from '../../theme/ThemeProvider';
import { useT } from '../../i18n/LanguageProvider';

interface Props {
  icon: keyof typeof Ionicons.glyphMap;
  text: string;
  /** Adds a close button. Without it the notice stays for as long as it is true. */
  onClose?: () => void;
}

/** Something the learner should know, in a sentence, at the top of Home. */
export default function NoticeCard({ icon, text, onClose }: Props) {
  const c = useColors();
  const t = useT();
  const s = useMemo(() => makeStyles(c), [c]);
  return (
    <View style={s.card}>
      <Ionicons name={icon} size={22} color={c.fireText} />
      <Text style={s.text}>{text}</Text>
      {onClose ? (
        <Pressable onPress={onClose} style={s.close} accessibilityRole="button" accessibilityLabel={t.common.close}>
          <Ionicons name="close" size={20} color={c.gray[500]} />
        </Pressable>
      ) : null}
    </View>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, backgroundColor: c.fireSoft, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: c.fireSoftBorder, paddingVertical: SPACING.sm, paddingHorizontal: SPACING.md, marginBottom: SPACING.md },
  text: { flex: 1, fontSize: FONT_SIZE.sm, lineHeight: 20, color: c.midnight[800], paddingVertical: SPACING.xs },
  close: { width: 44, height: 44, marginRight: -SPACING.sm, justifyContent: 'center', alignItems: 'center' },
});
