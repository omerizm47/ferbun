import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SPACING, RADIUS, FONT_SIZE, SHADOWS, ThemeColors } from '../../theme';
import { useColors } from '../../theme/ThemeProvider';
import { useT } from '../../i18n/LanguageProvider';
import { useChrome } from '../../hooks/useChrome';
import AnimatedProgressBar from '../ui/AnimatedProgressBar';

/** Today's XP against the daily goal. */
export default function GoalCard({ xp, goal }: { xp: number; goal: number }) {
  const c = useColors();
  const t = useT();
  const chrome = useChrome();
  const s = useMemo(() => makeStyles(c), [c]);
  const met = xp >= goal;
  const count = `${xp} / ${goal} XP`;
  return (
    <View style={s.card}>
      {/* The bar says both of these. */}
      <View style={s.top} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <View style={[s.iconChip, { backgroundColor: met ? c.kurdishSoft : c.fireSoft }]}>
          <Ionicons name={met ? 'checkmark-circle' : 'flag'} size={16} color={met ? c.successText : c.fireText} />
        </View>
        <Text style={s.title}>{t.reminders.dailyGoal}</Text>
        <Text style={s.count}>{count}</Text>
      </View>
      <AnimatedProgressBar
        progress={goal > 0 ? xp / goal : 0}
        height={8}
        minFill={0.02}
        trackColor={c.gray[200]}
        fillColor={met ? c.kurdish[500] : c.fire[500]}
        accessibilityLabel={t.reminders.dailyGoal}
        valueText={count}
      />
      <Text style={s.hint}>{met ? t.reminders.goalMet(chrome.goalMetPraise) : t.reminders.goalRemaining(goal - xp)}</Text>
    </View>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  card: { backgroundColor: c.white, borderRadius: RADIUS.lg, padding: SPACING.md, marginBottom: SPACING.md, borderWidth: 1, borderColor: c.gray[100], ...SHADOWS.sm },
  top: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: SPACING.sm, marginBottom: 10 },
  iconChip: { width: 30, height: 30, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  title: { flexGrow: 1, fontSize: FONT_SIZE.sm, fontWeight: '800', color: c.midnight[800], letterSpacing: -0.2 },
  count: { fontSize: FONT_SIZE.xs, fontWeight: '700', color: c.gray[500] },
  hint: { fontSize: FONT_SIZE.xs, color: c.gray[500], marginTop: 7 },
});
