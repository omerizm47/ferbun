import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SPACING, RADIUS, FONT_SIZE, SHADOWS, RAPID_FIRE_MIN_RIGHT, ThemeColors } from '../../theme';
import { useColors } from '../../theme/ThemeProvider';
import { useChrome } from '../../hooks/useChrome';
import { useAnnounce } from '../../hooks/useAnnounce';
import { useLang } from '../../i18n/LanguageProvider';
import { vocabGloss } from '../../i18n/content';
import type { RapidFireResult } from '../../stores/progressStore';
import Button from '../ui/Button';
import type { Round } from './round';

interface Props {
  round: Round;
  result: RapidFireResult;
  onAgain: () => void;
  /** Left out when none of the missed words needs it any more. */
  onPracticeMissed?: () => void;
  onQuit: () => void;
}

export default function ResultPanel({ round, result, onAgain, onPracticeMissed, onQuit }: Props) {
  const c = useColors();
  const { t, lang } = useLang();
  const chrome = useChrome();
  const s = useMemo(() => makeStyles(c), [c]);
  const { right, asked, missed, ending } = round;
  const headline = ending === 'time' ? t.marathon.timeUp : ending === 'done' ? t.marathon.roundDone : t.marathon.roundLeft;
  const praise = right === 0 ? t.marathon.noPoints : result.isNewBest ? t.marathon.newRecord : undefined;
  // The card had the focus and is gone, so the outcome is spoken.
  useAnnounce([headline, praise, `${t.marathon.yourScore}: ${right}`].filter(Boolean).join(' '));

  const rows = [
    { label: t.marathon.yourScore, value: String(right) },
    { label: t.marathon.highScore, value: String(result.best) },
    { label: t.marathon.mistakes, value: String(asked - right) },
    ...(result.xpAwarded > 0 ? [{ label: t.lesson.xpLabel, value: `+${result.xpAwarded}` }] : []),
  ];

  return (
    <View style={s.fill}>
      <ScrollView contentContainerStyle={s.content} alwaysBounceVertical={false}>
        <Ionicons
          name={result.isNewBest ? 'trophy' : ending === 'time' ? 'timer-outline' : 'flag-outline'}
          size={72}
          color={result.isNewBest ? c.warning : c.gray[400]}
        />
        {/* The taught line says that the time is up, so it stands only over a round that ended that way. */}
        {ending === 'time' && chrome.timeUpTitle ? <Text style={s.taught} maxFontSizeMultiplier={1.5}>{chrome.timeUpTitle}</Text> : null}
        <Text style={s.title} accessibilityRole="header">{headline}</Text>
        {praise ? <Text style={[s.praise, right === 0 && s.quiet]}>{praise}</Text> : null}

        <View style={s.box}>
          {rows.map((row, i) => (
            <View key={row.label} style={[s.row, i > 0 && s.rowBorder]} accessible accessibilityLabel={`${row.label}: ${row.value}`}>
              <Text style={s.rowLabel}>{row.label}</Text>
              <Text style={s.rowValue}>{row.value}</Text>
            </View>
          ))}
        </View>
        <Text style={s.note}>{result.counted ? t.marathon.counted : t.marathon.notCounted(RAPID_FIRE_MIN_RIGHT)}</Text>

        {missed.length > 0 ? (
          <View style={s.box}>
            <Text style={s.listTitle} accessibilityRole="header">{t.marathon.missedTitle}</Text>
            {missed.map((word) => (
              <View key={word.id} style={[s.missed, s.rowBorder]} accessible accessibilityLabel={`${word.wordKu}: ${vocabGloss(word, lang)}`}>
                <Text style={s.missedTaught}>{word.wordKu}</Text>
                <Text style={s.missedGloss}>{vocabGloss(word, lang)}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </ScrollView>
      <View style={s.actions}>
        <Button label={t.marathon.tryAgain} icon="refresh" onPress={onAgain} />
        {onPracticeMissed ? (
          <Button label={t.review.weakTitle} icon="barbell-outline" variant="secondary" onPress={onPracticeMissed} />
        ) : null}
        <Button label={t.marathon.quit} variant="ghost" onPress={onQuit} />
      </View>
    </View>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  fill: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: SPACING.lg, gap: SPACING.sm },
  taught: { fontSize: FONT_SIZE.xxl, fontWeight: '800', color: c.fireText, letterSpacing: -0.5, textAlign: 'center' },
  title: { fontSize: FONT_SIZE.md, fontWeight: '600', color: c.midnight[800], textAlign: 'center' },
  praise: { fontSize: FONT_SIZE.lg, fontWeight: '800', color: c.successText, textAlign: 'center' },
  quiet: { fontSize: FONT_SIZE.sm, fontWeight: '600', color: c.gray[600] },
  box: { alignSelf: 'stretch', backgroundColor: c.white, borderWidth: 1, borderColor: c.gray[100], borderRadius: RADIUS.lg, paddingHorizontal: SPACING.md, marginTop: SPACING.sm, ...SHADOWS.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: SPACING.md, paddingVertical: 10 },
  rowBorder: { borderTopWidth: 1, borderTopColor: c.gray[100] },
  rowLabel: { flex: 1, fontSize: FONT_SIZE.sm, fontWeight: '600', color: c.gray[600] },
  rowValue: { fontSize: FONT_SIZE.lg, fontWeight: '800', color: c.midnight[800] },
  note: { fontSize: FONT_SIZE.sm, color: c.gray[600], textAlign: 'center' },
  listTitle: { fontSize: FONT_SIZE.xs, fontWeight: '800', color: c.gray[500], letterSpacing: 0.5, paddingVertical: 10 },
  missed: { paddingVertical: 10 },
  missedTaught: { fontSize: FONT_SIZE.md, fontWeight: '800', color: c.midnight[800] },
  missedGloss: { fontSize: FONT_SIZE.sm, color: c.gray[600], marginTop: 2 },
  actions: { paddingHorizontal: SPACING.lg, paddingBottom: SPACING.md, gap: SPACING.sm },
});
