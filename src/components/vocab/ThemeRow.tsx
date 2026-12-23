import React, { useMemo } from 'react';
import { View, Text, StyleSheet, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { VocabTheme } from '../../data/vocabulary';
import { SPACING, RADIUS, FONT_SIZE, SHADOWS, ThemeColors } from '../../theme';
import { useColors } from '../../theme/ThemeProvider';
import { useLang } from '../../i18n/LanguageProvider';
import { themeLabel } from '../../i18n/content';
import { toIconName } from '../../utils/icons';
import AnimatedProgressBar from '../ui/AnimatedProgressBar';
import MotifTile from '../ui/MotifTile';
import PressableScale from '../ui/PressableScale';
import { fitWords } from '../flashcards/textFit';

interface Props {
  theme: VocabTheme;
  total: number;
  /** Words of the theme that are in the deck. */
  started: number;
  /** Has to be the same function on every render: the row is memoised. */
  onOpen: (themeId: string) => void;
}

const TILE = 54;
const ARROW = 18;

function ThemeRow({ theme, total, started, onOpen }: Props) {
  const c = useColors();
  const { t, lang } = useLang();
  const s = useMemo(() => makeStyles(c), [c]);
  const { width, fontScale } = useWindowDimensions();
  // What the tile and the arrow leave of the row.
  const room = width - 2 * SPACING.lg - 4 * SPACING.md - TILE - ARROW - 2;
  const label = themeLabel(theme, lang);
  const progress = started > 0 ? t.vocab.themeProgress(started, total) : t.vocab.wordCount(total);
  return (
    <PressableScale style={s.card} onPress={() => onOpen(theme.id)} accessibilityLabel={`${theme.labelKu}, ${label}. ${progress}`}>
      <MotifTile icon={toIconName(theme.icon)} color={theme.color} size={TILE} />
      <View style={s.info}>
        <Text style={[s.taught, { fontSize: fitWords(theme.labelKu, FONT_SIZE.lg, room, fontScale) }]}>{theme.labelKu}</Text>
        <Text style={s.sub}>{label}</Text>
        <Text style={s.sub}>{progress}</Text>
        {/* The line above says the same in words. */}
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <AnimatedProgressBar progress={total > 0 ? started / total : 0} height={5} fillColor={c.success} style={s.bar} />
        </View>
      </View>
      <Ionicons name="chevron-forward" size={ARROW} color={c.gray[400]} />
    </PressableScale>
  );
}

export default React.memo(ThemeRow);

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: c.white, padding: SPACING.md, borderRadius: RADIUS.lg, marginBottom: 10, borderWidth: 1, borderColor: c.gray[100], ...SHADOWS.sm },
  info: { flex: 1, marginHorizontal: SPACING.md },
  taught: { fontSize: FONT_SIZE.lg, fontWeight: '800', color: c.midnight[800], letterSpacing: -0.2 },
  sub: { fontSize: FONT_SIZE.xs, color: c.gray[500], marginTop: 2 },
  bar: { marginTop: 6 },
});
