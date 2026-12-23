import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SPACING, FONT_SIZE, TYPOGRAPHY, ThemeColors } from '../../theme';
import { useColors } from '../../theme/ThemeProvider';
import { KilimDiamond } from '../ui/KurdishDecorations';

interface Props {
  /** Short Kurmanji · English instruction, e.g. "HILBIJÊRE · CHOOSE". The bridge half is stored uppercase. */
  kicker: string;
  questionKu?: string;
  questionEn?: string;
}

/**
 * Shared, culturally-grounded prompt header for every exercise. A small kilim
 * lozenge sits beside a bilingual instruction kicker, with the Kurmanji prompt
 * led in ember and the English support line beneath — so each question reads as
 * crafted and consistent rather than bare text.
 */
export default function QuestionPrompt({ kicker, questionKu, questionEn }: Props) {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  return (
    <View style={styles.wrap}>
      <View style={styles.kickerRow}>
        <KilimDiamond size={13} color={c.fire[400]} />
        <Text style={styles.kicker} maxFontSizeMultiplier={2}>{kicker.toUpperCase()}</Text>
      </View>
      {questionKu ? <Text style={styles.ku} maxFontSizeMultiplier={1.8} accessibilityRole="header">{questionKu}</Text> : null}
      {questionEn ? <Text style={styles.en} accessibilityRole={questionKu ? undefined : 'header'}>{questionEn}</Text> : null}
    </View>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  wrap: { marginBottom: SPACING.xl },
  kickerRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: SPACING.md },
  kicker: { ...TYPOGRAPHY.kicker, color: c.fireText, flexShrink: 1 },
  ku: { fontSize: 28, fontWeight: '800', color: c.fire[600], lineHeight: 36 },
  en: { fontSize: FONT_SIZE.md, fontWeight: '500', color: c.gray[600], lineHeight: 24, marginTop: SPACING.sm },
});

