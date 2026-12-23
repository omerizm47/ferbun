import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SPACING, RADIUS, FONT_SIZE, SHADOWS, ThemeColors } from '../../theme';
import { useColors } from '../../theme/ThemeProvider';
import { solidPair } from '../../theme/contrast';
import { useChrome } from '../../hooks/useChrome';
import { useAnnounce } from '../../hooks/useAnnounce';
import { useT } from '../../i18n/LanguageProvider';
import Button from '../ui/Button';
import { KurdishSun, KilimBorder } from '../ui/KurdishDecorations';
import UpperText from '../ui/UpperText';

interface Props {
  known: number;
  learning: number;
  xp: number;
  /** Closed before the last card. The answers given are saved all the same. */
  leftEarly: boolean;
  /** Words still waiting in the review this session was a part of. */
  waiting: number;
  accent: string;
  onContinue: () => void;
  onDone: () => void;
}

/** The end of a flashcard session: what was reviewed and what it earned. */
export default function ReviewSummary({ known, learning, xp, leftEarly, waiting, accent, onContinue, onDone }: Props) {
  const c = useColors();
  const t = useT();
  const chrome = useChrome();
  const s = useMemo(() => makeStyles(c), [c]);
  const medal = solidPair(accent);
  const headline = leftEarly ? t.flashcard.leftEarly : t.flashcard.reviewComplete;
  const reviewed = t.flashcard.reviewed(known + learning);
  // The card this replaces had the focus, so the outcome is spoken.
  useAnnounce(`${headline}. ${reviewed}`);

  const stats = [
    { icon: 'checkmark-done', color: c.success, value: String(known), label: t.flashcard.known },
    { icon: 'refresh', color: c.fire[500], value: String(learning), label: t.flashcard.learning },
    { icon: 'star', color: c.warning, value: `+${xp}`, label: t.lesson.xpLabel },
  ] as const;

  return (
    <View style={s.fill}>
      <ScrollView contentContainerStyle={s.content} alwaysBounceVertical={false}>
        <View style={s.medalWrap}>
          <View style={s.rays} pointerEvents="none">
            <KurdishSun size={150} color={c.fire[200]} />
          </View>
          <View style={[s.medal, { backgroundColor: medal.fill }]}>
            <Ionicons name={leftEarly ? 'bookmark' : 'ribbon'} size={52} color={medal.on} />
          </View>
        </View>
        {chrome.reviewDoneTitle ? <Text style={s.title} maxFontSizeMultiplier={1.5}>{chrome.reviewDoneTitle}</Text> : null}
        <UpperText style={s.headline} accessibilityRole="header">{headline}</UpperText>
        <View style={s.kilim} pointerEvents="none">
          <KilimBorder width={120} color={c.fire[300]} />
        </View>
        <Text style={s.reviewed}>{reviewed}</Text>
        <View style={s.stats}>
          {stats.map((stat) => (
            <View key={stat.label} style={s.stat} accessible accessibilityLabel={`${stat.label}: ${stat.value}`}>
              <Ionicons name={stat.icon} size={18} color={stat.color} />
              <Text style={s.statValue} maxFontSizeMultiplier={1.5}>{stat.value}</Text>
              <Text style={s.statLabel} maxFontSizeMultiplier={1.6}>{stat.label}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
      <View style={s.actions}>
        {waiting > 0 ? (
          <>
            <Text style={s.waiting}>{t.flashcard.moreDue(waiting)}</Text>
            <Button label={t.common.continue} icon="arrow-forward" iconPosition="right" onPress={onContinue} />
            <Button label={t.common.done} variant="ghost" onPress={onDone} />
          </>
        ) : (
          <Button label={t.common.done} icon="checkmark" iconPosition="right" onPress={onDone} />
        )}
      </View>
    </View>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  fill: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: SPACING.lg },
  medalWrap: { width: 150, height: 150, justifyContent: 'center', alignItems: 'center', marginBottom: SPACING.md },
  rays: { position: 'absolute', opacity: 0.55 },
  medal: { width: 96, height: 96, borderRadius: 48, justifyContent: 'center', alignItems: 'center', ...SHADOWS.lg },
  title: { fontSize: FONT_SIZE.xxxl, fontWeight: '800', color: c.fireText, letterSpacing: -0.5, textAlign: 'center' },
  headline: { fontSize: FONT_SIZE.xs, fontWeight: '700', color: c.gray[500], letterSpacing: 2, marginTop: 2, textAlign: 'center' },
  kilim: { marginVertical: SPACING.md, opacity: 0.9 },
  reviewed: { fontSize: FONT_SIZE.md, color: c.gray[500], textAlign: 'center', marginBottom: SPACING.lg },
  // Boxes that no longer fit next to each other wrap under one another.
  stats: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12, alignSelf: 'stretch' },
  stat: { flexGrow: 1, minWidth: 92, maxWidth: 180, alignItems: 'center', backgroundColor: c.white, paddingVertical: SPACING.md, paddingHorizontal: SPACING.sm, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: c.gray[100], gap: 4, ...SHADOWS.sm },
  statValue: { fontSize: FONT_SIZE.xxl, fontWeight: '800', color: c.midnight[800] },
  statLabel: { fontSize: FONT_SIZE.xs, color: c.gray[500], letterSpacing: 0.5, textAlign: 'center' },
  actions: { paddingHorizontal: SPACING.lg, paddingBottom: SPACING.md, gap: SPACING.sm },
  waiting: { fontSize: FONT_SIZE.sm, color: c.gray[500], textAlign: 'center' },
});
