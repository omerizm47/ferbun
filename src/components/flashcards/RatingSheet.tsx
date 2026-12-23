import React, { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SPACING, RADIUS, FONT_SIZE, TYPOGRAPHY, ThemeColors } from '../../theme';
import { useColors } from '../../theme/ThemeProvider';
import { bilingualKicker } from '../../data/chrome';
import { useChrome } from '../../hooks/useChrome';
import { useT } from '../../i18n/LanguageProvider';
import Button from '../ui/Button';
import { KilimDiamond } from '../ui/KurdishDecorations';
import { LARGE_TEXT, pairLayout } from './textFit';

interface Props {
  /** The answer has been looked at. Until then that is the only thing to do. */
  seen: boolean;
  /** Explains swiping; for the first card of a session. */
  showHint: boolean;
  bottomInset: number;
  onTurn: () => void;
  onRate: (knows: boolean) => void;
}

const GAP = 12;
const ICON = 28;
const BORDER = 1.5;

/**
 * The buttons under the card. The sheet is there from the start and keeps its
 * height as long as the two answers fit side by side, so the card does not jump
 * when it is turned over.
 */
export default function RatingSheet({ seen, showHint, bottomInset, onTurn, onRate }: Props) {
  const c = useColors();
  const t = useT();
  const chrome = useChrome();
  const s = useMemo(() => makeStyles(c), [c]);
  const { width, fontScale } = useWindowDimensions();
  const room = (width - 2 * SPACING.lg - GAP) / 2 - 2 * (SPACING.sm + BORDER);
  const layout = pairLayout([t.flashcard.stillLearning, t.flashcard.iKnow], FONT_SIZE.sm * fontScale, room, ICON + SPACING.sm);
  const stacked = layout === 'stacked';
  // The card needs the height more than the question and the tip do.
  const large = fontScale > LARGE_TEXT;

  return (
    <View style={[s.sheet, { paddingBottom: bottomInset + SPACING.md }]}>
      {large ? null : (
        <View style={s.promptRow}>
          <KilimDiamond size={12} color={c.fire[400]} />
          <Text style={s.prompt}>{bilingualKicker(chrome.knowPrompt, t.flashcard.knowPrompt)}</Text>
        </View>
      )}
      {seen ? (
        <View style={[s.actions, stacked && s.stacked]}>
          <TouchableOpacity style={[s.rate, !stacked && s.half, s.learning]} onPress={() => onRate(false)} activeOpacity={0.85} accessibilityRole="button" accessibilityLabel={t.flashcard.stillLearning}>
            {layout === 'labels' ? null : (
              <View style={[s.icon, { backgroundColor: c.error }]}>
                <Ionicons name="refresh" size={18} color={c.onAccent} />
              </View>
            )}
            <Text style={[s.rateText, { color: c.error }]}>{t.flashcard.stillLearning}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[s.rate, !stacked && s.half, s.known]} onPress={() => onRate(true)} activeOpacity={0.85} accessibilityRole="button" accessibilityLabel={t.flashcard.iKnow}>
            {layout === 'labels' ? null : (
              <View style={[s.icon, { backgroundColor: c.success }]}>
                <Ionicons name="checkmark" size={18} color={c.onAccent} />
              </View>
            )}
            <Text style={[s.rateText, { color: c.successText }]}>{t.flashcard.iKnow}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        // Turning the card brings its own haptic.
        <Button label={t.flashcard.showAnswer} icon="sync-outline" onPress={onTurn} haptic={false} />
      )}
      {showHint && !large ? <Text style={s.hint}>{t.flashcard.swipeHint}</Text> : null}
    </View>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  sheet: {
    backgroundColor: c.white, borderTopLeftRadius: 28, borderTopRightRadius: 28,
    paddingHorizontal: SPACING.lg, paddingTop: SPACING.md,
    shadowColor: c.black, shadowOffset: { width: 0, height: -6 }, shadowOpacity: 0.1, shadowRadius: 18, elevation: 12,
  },
  promptRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginBottom: 12 },
  // The strings are stored uppercased already; the style's own transform would get the Turkish İ wrong.
  prompt: { ...TYPOGRAPHY.kicker, textTransform: 'none', color: c.fireText, flexShrink: 1, textAlign: 'center' },
  actions: { flexDirection: 'row', gap: GAP },
  stacked: { flexDirection: 'column', gap: SPACING.sm },
  rate: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACING.sm, paddingHorizontal: SPACING.sm, paddingVertical: SPACING.sm, borderRadius: RADIUS.lg, borderWidth: BORDER },
  half: { flex: 1 },
  learning: { backgroundColor: c.errorBg, borderColor: c.errorBorder },
  known: { backgroundColor: c.successBg, borderColor: c.successBorder },
  icon: { width: ICON, height: ICON, borderRadius: ICON / 2, justifyContent: 'center', alignItems: 'center' },
  rateText: { fontSize: FONT_SIZE.sm, fontWeight: '700', flexShrink: 1 },
  hint: { fontSize: FONT_SIZE.xs, color: c.gray[500], textAlign: 'center', marginTop: SPACING.sm },
});
