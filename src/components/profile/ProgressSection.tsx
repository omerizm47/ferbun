import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FONT_SIZE, SPACING, STREAK_LEVELS, ThemeColors, XP_PER_LEVEL } from '../../theme';
import { useColors } from '../../theme/ThemeProvider';
import { useT } from '../../i18n/LanguageProvider';
import { streakTierName } from '../../i18n/content';
import { streakLevelFor, useProgressStore } from '../../stores/progressStore';
import { MASTERED_LEVEL } from '../../utils/badges';
import AnimatedProgressBar from '../ui/AnimatedProgressBar';
import MotifTile from '../ui/MotifTile';
import UpperText from '../ui/UpperText';
import { Card } from './controls';

const TIERS = [
  { level: STREAK_LEVELS.CANDLE, icon: 'flame-outline', shade: 300 },
  { level: STREAK_LEVELS.SPARK, icon: 'flash-outline', shade: 400 },
  { level: STREAK_LEVELS.CAMPFIRE, icon: 'flame', shade: 500 },
  { level: STREAK_LEVELS.BONFIRE, icon: 'bonfire-outline', shade: 600 },
  { level: STREAK_LEVELS.NEWROZ, icon: 'sunny', shade: 700 },
] as const;

/** Level, streak and word strength: where the learner stands and what comes next. */
export default function ProgressSection() {
  const c = useColors();
  const t = useT();
  const s = useMemo(() => makeStyles(c), [c]);
  const { totalXp, currentLevel, streakCount, bestStreak, vocabMastery } = useProgressStore();

  const xpInLevel = totalXp % XP_PER_LEVEL;
  const levelName = `${t.profile.level} ${currentLevel}`;
  const levelXp = `${xpInLevel} / ${XP_PER_LEVEL} XP`;

  const tier = TIERS.find(({ level }) => level === streakLevelFor(streakCount)) ?? TIERS[0];
  const next = TIERS.find(({ level }) => level.min > streakCount);
  const tierName = streakTierName(tier.level.label, t);
  const toNext = next && t.profile.nextTier(next.level.min - streakCount, streakTierName(next.level.label, t));
  const best = bestStreak > 0 && t.profile.bestStreak(bestStreak);

  const words = useMemo(() => {
    const levels = Object.values(vocabMastery).map((m) => m.masteryLevel);
    const mastered = levels.filter((l) => l >= MASTERED_LEVEL).length;
    const familiar = levels.filter((l) => l >= 2).length - mastered;
    return { total: levels.length, learning: levels.length - familiar - mastered, familiar, mastered };
  }, [vocabMastery]);
  const strengths = [
    { label: t.profile.srsLearning, count: words.learning, color: c.fire[400] },
    { label: t.profile.srsFamiliar, count: words.familiar, color: c.warning },
    { label: t.profile.statMastered, count: words.mastered, color: c.kurdish[500] },
  ];

  return (
    <View style={s.wrap}>
      <Card>
        <View style={s.block}>
          <View style={s.line}>
            <Text style={s.heading}>{levelName}</Text>
            <Text style={s.quiet}>{levelXp}</Text>
          </View>
          <AnimatedProgressBar progress={xpInLevel / XP_PER_LEVEL} height={8} minFill={0.02} accessibilityLabel={levelName} valueText={levelXp} />
          <Text style={s.quiet}>{t.profile.xpToNext(XP_PER_LEVEL - xpInLevel, currentLevel + 1)}</Text>
        </View>

        <View style={[s.block, s.streak]} accessible accessibilityLabel={[tierName, toNext, best].filter(Boolean).join('. ')}>
          <MotifTile icon={tier.icon} color={c.fire[tier.shade]} size={44} />
          <View style={s.streakText}>
            <Text style={s.heading}>{tierName}</Text>
            {toNext ? <Text style={s.quiet}>{toNext}</Text> : null}
            {best ? <Text style={s.quiet}>{best}</Text> : null}
          </View>
        </View>

        <View style={s.block}>
          <UpperText style={s.label} accessibilityRole="header">{t.profile.srsTitle}</UpperText>
          {words.total === 0 ? (
            <View style={s.empty}>
              <Ionicons name="bookmarks-outline" size={24} color={c.gray[400]} />
              <Text style={[s.quiet, s.emptyText]}>{t.profile.srsEmptyState}</Text>
            </View>
          ) : (
            <>
              <View style={s.bar} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                {strengths.filter((x) => x.count > 0).map((x) => (
                  <View key={x.label} style={{ flex: x.count, backgroundColor: x.color }} />
                ))}
              </View>
              <View style={s.legend} accessible accessibilityLabel={strengths.map((x) => `${x.label}: ${x.count}`).join(', ')}>
                {strengths.map((x) => (
                  <View key={x.label} style={s.legendItem}>
                    <View style={[s.dot, { backgroundColor: x.color }]} />
                    <Text style={s.quiet}>
                      {x.label} <Text style={s.count}>{x.count}</Text>
                    </Text>
                  </View>
                ))}
              </View>
              <View accessible>
                <UpperText style={s.tipTitle}>{t.profile.tipTitle}</UpperText>
                <Text style={s.quiet}>{t.profile.forgettingCurveTip}</Text>
              </View>
            </>
          )}
        </View>
      </Card>
    </View>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  wrap: { paddingHorizontal: SPACING.lg, marginTop: SPACING.lg },
  block: { paddingVertical: SPACING.md, gap: SPACING.sm },
  line: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', columnGap: SPACING.md },
  heading: { fontSize: FONT_SIZE.md, fontWeight: '800', color: c.midnight[800] },
  quiet: { fontSize: FONT_SIZE.xs, lineHeight: 17, color: c.gray[500] },
  label: { fontSize: FONT_SIZE.xs, fontWeight: '700', letterSpacing: 1, color: c.gray[500] },
  streak: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  streakText: { flex: 1 },
  bar: { height: 12, borderRadius: 6, flexDirection: 'row', overflow: 'hidden', backgroundColor: c.gray[100] },
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: SPACING.md, rowGap: SPACING.xs },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  count: { fontWeight: '700', color: c.midnight[800] },
  tipTitle: { fontSize: 11, fontWeight: '800', letterSpacing: 1, color: c.fireText, marginTop: SPACING.xs, marginBottom: 2 },
  empty: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  emptyText: { flex: 1 },
});
