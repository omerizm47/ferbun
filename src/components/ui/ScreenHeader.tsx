import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SPACING, ThemeColors } from '../../theme';
import { useColors } from '../../theme/ThemeProvider';
import { legibleOn } from '../../theme/contrast';
import { useTightText } from '../../theme/useTightText';
import { useT } from '../../i18n/LanguageProvider';
import { KilimBorder, KurdishSun } from './KurdishDecorations';
import UpperText from './UpperText';

interface ScreenHeaderProps {
  /** Kurmanji title — leads the header to anchor Kurdish identity. */
  titleKu: string;
  /** English label rendered as a small overline above the Kurmanji title. */
  titleEn?: string;
  /** Show a back chevron and call this on press. */
  onBack?: () => void;
  /** Decoration on the trailing side. Left out where the text is so large that it needs the room. */
  right?: React.ReactNode;
  /** Accent colour for the overline and kilim motif, as '#RRGGBB'. Defaults to Newroz fire. */
  accent?: string;
  /** Safe-area top inset to apply as top padding. */
  topInset?: number;
  /** Render a faint Kurdish-sun crest in the top corner. */
  emblem?: boolean;
}

/**
 * Unified, culturally-grounded screen header used across the app. Leads with the
 * Kurmanji name, supports an English overline, and carries a small kilim motif —
 * the recurring woven-textile accent that ties the screens together. The name is
 * what the learner came to read, so it is never cut: with large text on a narrow
 * screen it moves under the back button and has the whole width.
 */
export default function ScreenHeader({
  titleKu,
  titleEn,
  onBack,
  right,
  accent,
  topInset = 0,
  emblem = false,
}: ScreenHeaderProps) {
  const c = useColors();
  const t = useT();
  const styles = useMemo(() => makeStyles(c), [c]);
  const tone = accent ?? c.fire[600];
  const overlineColor = accent ? legibleOn(accent, c.cream[50]) : c.fireText;
  const titleBelow = useTightText() && !!onBack;
  // Empty when the track has no authored title: drop the row, don't leave it blank.
  const title = titleKu ? <Text style={styles.title} maxFontSizeMultiplier={1.5} accessibilityRole="header">{titleKu}</Text> : null;
  return (
    <View style={[styles.header, { paddingTop: topInset + SPACING.sm }]}>
      {emblem && (
        <View style={[styles.emblem, { top: topInset - 4 }]} pointerEvents="none">
          <KurdishSun size={72} color={c.fire[300]} animate={true} />
        </View>
      )}
      <View style={[styles.row, titleBelow && styles.rowAbove]}>
        {onBack && (
          <Pressable onPress={onBack} hitSlop={8} style={styles.back} accessibilityRole="button" accessibilityLabel={t.common.goBack}>
            <Ionicons name="arrow-back" size={22} color={c.midnight[800]} />
          </Pressable>
        )}
        <View style={styles.titleArea}>
          {titleEn && <UpperText style={[styles.overline, { color: overlineColor }]} maxFontSizeMultiplier={1.8} accessibilityRole={titleKu ? undefined : 'header'}>{titleEn}</UpperText>}
          {!titleBelow && title}
        </View>
        {right && !titleBelow ? <View style={styles.right}>{right}</View> : null}
      </View>
      {titleBelow && title}
      <View style={styles.kilim} pointerEvents="none">
        <KilimBorder width={52} color={tone} />
      </View>
    </View>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  header: { paddingHorizontal: SPACING.lg, paddingBottom: SPACING.md },
  emblem: { position: 'absolute', right: SPACING.md, opacity: 0.5 },
  row: { flexDirection: 'row', alignItems: 'flex-end' },
  rowAbove: { alignItems: 'center' },
  back: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center', marginLeft: -SPACING.sm, marginBottom: 2 },
  titleArea: { flex: 1 },
  overline: { fontSize: 11, fontWeight: '700', letterSpacing: 1.6, marginBottom: 2 },
  title: { fontSize: 27, fontWeight: '800', color: c.midnight[800], letterSpacing: -0.5 },
  right: { justifyContent: 'flex-end', alignItems: 'flex-end', paddingBottom: 2 },
  kilim: { marginTop: SPACING.sm, opacity: 0.85 },
});
