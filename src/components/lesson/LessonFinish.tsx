import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInUp, ZoomIn } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { SPACING, RADIUS, FONT_SIZE, SHADOWS, TYPOGRAPHY, ThemeColors } from '../../theme';
import { useColors } from '../../theme/ThemeProvider';
import { useAnnounce } from '../../hooks/useAnnounce';
import { useChrome } from '../../hooks/useChrome';
import { useLang } from '../../i18n/LanguageProvider';
import { formatPercent, lessonTitle, unitTitle } from '../../i18n/content';
import type { Unit } from '../../data/types';
import type { LessonResult } from '../../stores/progressStore';
import Button from '../ui/Button';
import { KilimBorder, KurdishSun, NewrozFlame } from '../ui/KurdishDecorations';
import type { Meaning } from './missed';
import { Ending, RETRY_BELOW, WhatNext } from './path';
import { COMBO_SHOWN } from './useLessonSession';

/** Buttons stay in reach below the scroll until large text needs the room itself. */
const PINNED_UP_TO = 1.3;

interface Props {
  score: number;
  correct: number;
  total: number;
  maxCombo: number;
  result: LessonResult;
  /** What to look at again, one line each. */
  review: Meaning[];
  unit: Unit | undefined;
  next: WhatNext;
  /** The unit or course that this run brought to its end. */
  ending: Ending | null;
  onRetry: () => void;
  onNext: () => void;
  onUnit: () => void;
  topInset: number;
  bottomInset: number;
}

/** The end of a lesson: how it went, what to look at again, and where to go from here. */
export default function LessonFinish({
  score, correct, total, maxCombo, result, review, unit, next, ending, onRetry, onNext, onUnit, topInset, bottomInset,
}: Props) {
  const c = useColors();
  const { t, lang } = useLang();
  const chrome = useChrome();
  const { fontScale } = useWindowDimensions();
  const styles = useMemo(() => makeStyles(c), [c]);

  const retry = score < RETRY_BELOW;
  const headline = ending === 'courseDone' ? t.lesson.courseComplete : ending === 'unit' ? t.lesson.unitComplete : t.lesson.complete;
  const endingLine = ending === 'courseDone'
    ? t.lesson.courseCompleteSub
    : ending === 'unit' && unit ? t.lesson.unitCompleteSub(unitTitle(unit, lang)) : null;

  const { text: message, icon } =
    score >= 100 ? { text: t.lesson.finishMessages.min100, icon: 'checkmark-circle' as const }
    : score >= 80 ? { text: t.lesson.finishMessages.min80, icon: 'star' as const }
    : score >= 50 ? { text: t.lesson.finishMessages.min50, icon: 'trending-up' as const }
    : { text: t.lesson.finishMessages.min0, icon: 'refresh' as const };
  const xpHint = result.xpAwarded > 0 ? null : result.xpLeft > 0 ? t.lesson.replayXpHint : t.lesson.replayAllEarned;

  const stats = [
    { icon: 'ribbon' as const, color: c.fire[500], value: formatPercent(score, lang), label: t.lesson.scoreLabel },
    { icon: 'checkmark-done' as const, color: c.kurdish[500], value: `${correct}/${total}`, label: t.lesson.correctLabel },
    { icon: 'star' as const, color: c.warning, value: `+${result.xpAwarded}`, label: t.lesson.xpLabel },
  ];

  useAnnounce([headline, endingLine, message, ...stats.map((s) => `${s.label}: ${s.value}`)].filter(Boolean).join('. '));

  const onward = {
    lesson: next.kind === 'lesson' && t.lesson.nextLesson(lessonTitle(next.lesson, lang)),
    unit: next.kind === 'unit' && t.lesson.nextUnit(unitTitle(next.unit, lang)),
    courseDone: t.review.title,
  }[next.kind] || t.common.continue;

  const pinned = fontScale <= PINNED_UP_TO;
  const buttons = (
    <View style={[styles.buttons, pinned && styles.buttonsPinned, { paddingBottom: bottomInset + SPACING.md }]}>
      {retry
        ? <Button label={t.lesson.tryAgain} icon="refresh" onPress={onRetry} />
        : <Button label={onward} icon="arrow-forward" iconPosition="right" onPress={onNext} />}
      <Button label={t.lesson.backToUnit} variant="ghost" onPress={onUnit} />
    </View>
  );

  return (
    <View style={[styles.container, { paddingTop: topInset }]}>
      <ScrollView style={styles.fill} contentContainerStyle={styles.scroll}>
        <Animated.View entering={ZoomIn.duration(320)} style={styles.medalWrap}>
          <View style={styles.medalRays} pointerEvents="none">
            <KurdishSun size={110} color={c.fire[200]} />
          </View>
          <LinearGradient
            colors={[c.fire[400], c.fire[600], c.fire[800]]}
            start={{ x: 0.1, y: 0 }}
            end={{ x: 0.9, y: 1 }}
            style={styles.medal}
          >
            <Ionicons name={ending ? 'trophy' : icon} size={36} color="#FFFFFF" />
          </LinearGradient>
        </Animated.View>
        {chrome.congratsTitle && !retry ? <Text style={styles.congrats}>{chrome.congratsTitle}</Text> : null}
        <Text style={ending ? styles.endingHeadline : styles.headline} accessibilityRole="header">{headline}</Text>
        <View style={styles.kilim} pointerEvents="none">
          <KilimBorder width={120} color={c.fire[300]} />
        </View>
        {endingLine ? <Text style={styles.ending}>{endingLine}</Text> : null}
        <Text style={styles.message}>{message}</Text>
        {maxCombo >= COMBO_SHOWN ? (
          <Animated.View entering={ZoomIn.delay(300)} style={styles.combo}>
            <NewrozFlame size={20} intensity={3} />
            <Text style={styles.comboText}>{t.lesson.maxCombo(maxCombo)}</Text>
          </Animated.View>
        ) : null}

        <View style={styles.stats}>
          {stats.map((s) => (
            <View key={s.label} style={styles.stat} accessible accessibilityLabel={`${s.label}: ${s.value}`}>
              <Ionicons name={s.icon} size={18} color={s.color} />
              {/* One short word each: a little smaller is easier to read than split in two. */}
              <Text style={styles.statValue} maxFontSizeMultiplier={1.6} numberOfLines={1} adjustsFontSizeToFit>{s.value}</Text>
              <Text style={styles.statLabel} maxFontSizeMultiplier={1.6} numberOfLines={1} adjustsFontSizeToFit>{s.label}</Text>
            </View>
          ))}
        </View>
        {result.comboBonus > 0 ? <Text style={styles.bonus}>{t.lesson.bonusXp(result.comboBonus)}</Text> : null}
        {xpHint ? <Text style={styles.hint}>{xpHint}</Text> : null}

        {review.length > 0 ? (
          <Animated.View entering={FadeInUp.delay(400).duration(350)} style={styles.review}>
            <Text style={styles.reviewLabel} accessibilityRole="header">{t.lesson.mistakesTitle}</Text>
            {review.map((line) => (
              <View key={`${line.ku}\n${line.gloss}`} style={styles.reviewRow} accessible accessibilityLabel={`${line.ku}, ${line.gloss}`}>
                <Text style={styles.reviewKu}>{line.ku}</Text>
                <Text style={styles.reviewGloss}>{line.gloss}</Text>
              </View>
            ))}
          </Animated.View>
        ) : null}
        {pinned ? null : buttons}
      </ScrollView>
      {pinned ? buttons : null}
    </View>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.cream[50] },
  fill: { flex: 1 },
  scroll: { flexGrow: 1, alignItems: 'center', paddingHorizontal: SPACING.lg, paddingTop: SPACING.sm, paddingBottom: SPACING.lg },
  medalWrap: { width: 110, height: 110, justifyContent: 'center', alignItems: 'center', marginBottom: SPACING.xs },
  medalRays: { position: 'absolute', opacity: 0.55 },
  medal: { width: 70, height: 70, borderRadius: 35, justifyContent: 'center', alignItems: 'center', ...SHADOWS.md },
  congrats: { fontSize: FONT_SIZE.xxl, fontWeight: '800', color: c.fireText, letterSpacing: -0.5, textAlign: 'center' },
  headline: { ...TYPOGRAPHY.kicker, color: c.gray[500], letterSpacing: 2, marginTop: 1, textAlign: 'center' },
  endingHeadline: { fontSize: FONT_SIZE.lg, fontWeight: '800', letterSpacing: 1, color: c.midnight[800], marginTop: 2, textAlign: 'center' },
  kilim: { marginVertical: SPACING.xs, opacity: 0.9 },
  ending: { fontSize: FONT_SIZE.md, fontWeight: '600', color: c.gray[700], textAlign: 'center', marginBottom: 4 },
  message: { fontSize: FONT_SIZE.sm, color: c.gray[600], textAlign: 'center', marginBottom: SPACING.md },
  combo: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, backgroundColor: c.fireSoft, paddingHorizontal: SPACING.md,
    paddingVertical: 10, borderRadius: RADIUS.md, borderWidth: 1, borderColor: c.fireSoftBorder, marginBottom: SPACING.md,
  },
  comboText: { fontSize: FONT_SIZE.md, fontWeight: '800', color: c.fireText, flexShrink: 1 },
  stats: { flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.md, alignSelf: 'stretch', justifyContent: 'center' },
  stat: {
    flex: 1, maxWidth: 140, alignItems: 'center', gap: 2, backgroundColor: c.white, paddingVertical: SPACING.md, paddingHorizontal: 4,
    borderRadius: RADIUS.lg, borderWidth: 1, borderColor: c.gray[100], ...SHADOWS.sm,
  },
  statValue: { fontSize: FONT_SIZE.lg, fontWeight: '800', color: c.midnight[800] },
  statLabel: { fontSize: 11, fontWeight: '600', color: c.gray[500], letterSpacing: 0.5, textAlign: 'center' },
  bonus: {
    fontSize: FONT_SIZE.sm, fontWeight: '800', color: c.successText, backgroundColor: c.successBg,
    paddingHorizontal: SPACING.sm, paddingVertical: 4, borderRadius: RADIUS.sm, marginBottom: SPACING.md, overflow: 'hidden',
  },
  hint: { fontSize: FONT_SIZE.sm, color: c.gray[500], textAlign: 'center', marginBottom: SPACING.md },
  review: {
    alignSelf: 'stretch', backgroundColor: c.white, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: c.gray[200],
    padding: SPACING.md, ...SHADOWS.sm,
  },
  reviewLabel: { ...TYPOGRAPHY.section, color: c.fireText, marginBottom: SPACING.sm },
  reviewRow: { paddingVertical: SPACING.sm, borderTopWidth: 1, borderTopColor: c.gray[100] },
  reviewKu: { fontSize: FONT_SIZE.md, fontWeight: '800', color: c.midnight[800] },
  reviewGloss: { fontSize: FONT_SIZE.sm, color: c.gray[500], marginTop: 2 },
  buttons: { alignSelf: 'stretch', paddingTop: SPACING.sm, gap: SPACING.xs },
  buttonsPinned: { paddingHorizontal: SPACING.lg, backgroundColor: c.cream[50] },
});
