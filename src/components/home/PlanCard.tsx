import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, Pressable, Switch, Platform, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SPACING, RADIUS, FONT_SIZE, SHADOWS, DAILY_GOAL_OPTIONS, ThemeColors } from '../../theme';
import { useColors } from '../../theme/ThemeProvider';
import { useLang } from '../../i18n/LanguageProvider';
import type { TrackContent } from '../../data/tracks';
import { turnRemindersOn } from '../../stores/reminderSync';
import { useSettingsStore } from '../../stores/settingsStore';
import { confirmAction } from '../../utils/confirm';
import { haptics } from '../../utils/haptics';
import { maxLessonXp } from '../../utils/lessonScoring';
import Button from '../ui/Button';

/** What the smallest lesson of the course pays for a run without mistakes, to measure a goal against. */
function smallestPerfectLesson({ courses, getExercisesForLesson }: TrackContent): number {
  const sizes = courses.flatMap((c) => c.units.flatMap((u) => u.lessons)).map((l) => getExercisesForLesson(l.id).length);
  return Math.min(...sizes.filter((n) => n > 0).map(maxLessonXp));
}

/**
 * The one time the app asks for a daily goal and a reminder: after the first
 * finished lesson, when the learner knows what they would be planning. Either
 * button ends it for good, and so do a few more lessons without an answer; both
 * settings stay in Profile. The reminder starts
 * switched off, so the system only asks someone who asked for it.
 */
export default function PlanCard({ content }: { content: TrackContent }) {
  const c = useColors();
  const { t, lang } = useLang();
  const s = useMemo(() => makeStyles(c), [c]);
  const { dailyGoalXp, reminderHour, setDailyGoalXp, setPlanOffered } = useSettingsStore();
  const [goal, setGoal] = useState(dailyGoalXp);
  const [remind, setRemind] = useState(false);
  const lessonXp = useMemo(() => smallestPerfectLesson(content), [content]);
  const remindLabel = t.plan.remind(`${String(reminderHour).padStart(2, '0')}:00`);

  const save = async () => {
    setDailyGoalXp(goal);
    setPlanOffered();
    if (!remind || (await turnRemindersOn(lang)) === 'on') return;
    confirmAction({
      title: t.reminders.permTitle,
      message: t.reminders.permMessage,
      cancelText: t.common.cancel,
      confirmText: t.reminders.openSettings,
      onConfirm: () => { Linking.openSettings(); },
    });
  };

  return (
    <View style={s.card}>
      <Text style={s.title} accessibilityRole="header">{t.plan.title}</Text>
      <Text style={s.sub}>{t.plan.sub(lessonXp)}</Text>
      <View style={s.goals} accessibilityRole="radiogroup">
        {DAILY_GOAL_OPTIONS.map((xp) => {
          const active = xp === goal;
          return (
            <Pressable
              key={xp}
              onPress={() => { haptics.selection(); setGoal(xp); }}
              style={[s.goal, active && s.goalActive]}
              accessibilityRole="radio"
              accessibilityState={{ checked: active }}
              accessibilityLabel={t.plan.goalA11y(xp)}
            >
              {active && <Ionicons name="checkmark" size={16} color={c.onAccent} />}
              <Text style={[s.goalText, active && { color: c.onAccent }]}>{xp} XP</Text>
            </Pressable>
          );
        })}
      </View>
      {Platform.OS !== 'web' && (
        <View style={s.remindRow}>
          <Text style={s.remindText} importantForAccessibility="no" accessibilityElementsHidden>{remindLabel}</Text>
          <Switch
            value={remind}
            onValueChange={(on) => { haptics.selection(); setRemind(on); }}
            trackColor={{ false: c.gray[300], true: c.fireSolid }}
            thumbColor="#FFFFFF"
            accessibilityLabel={remindLabel}
          />
        </View>
      )}
      <Button label={t.common.save} onPress={save} />
      <Button label={t.plan.notNow} variant="ghost" color={c.gray[600]} onPress={setPlanOffered} />
    </View>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  card: { backgroundColor: c.white, borderRadius: RADIUS.lg, padding: SPACING.md, marginBottom: SPACING.md, borderWidth: 1, borderColor: c.fireSoftBorder, ...SHADOWS.md },
  title: { fontSize: FONT_SIZE.lg, fontWeight: '800', color: c.midnight[800], letterSpacing: -0.3 },
  sub: { fontSize: FONT_SIZE.sm, lineHeight: 20, color: c.gray[500], marginTop: 4 },
  goals: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm, marginTop: SPACING.md },
  goal: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, minWidth: 64, minHeight: 44, paddingHorizontal: SPACING.md, borderRadius: RADIUS.full, borderWidth: 1, borderColor: c.gray[300] },
  goalActive: { backgroundColor: c.fireSolid, borderColor: c.fireSolid },
  goalText: { fontSize: FONT_SIZE.sm, fontWeight: '700', color: c.midnight[800] },
  remindRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, minHeight: 44, marginVertical: SPACING.md },
  remindText: { flex: 1, fontSize: FONT_SIZE.sm, lineHeight: 20, color: c.midnight[800] },
});
