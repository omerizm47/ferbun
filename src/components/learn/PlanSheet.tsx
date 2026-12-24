import React, { useMemo, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { DAILY_GOAL_OPTIONS } from '../../theme';
import { useColors } from '../../theme/themeContext';
import { useLang } from '../../i18n/LanguageProvider';
import type { TrackContent } from '../../data/tracks';
import { useTrackContent } from '../../hooks/useTrackContent';
import { turnRemindersOn } from '../../stores/reminderSync';
import { useSettingsStore } from '../../stores/settingsStore';
import { maxLessonXp } from '../../utils/lessonScoring';
import Btn from '../ui/Btn';
import Choice from '../ui/Choice';
import Sheet from '../ui/Sheet';
import Toggle from '../ui/Toggle';
import Txt from '../ui/Txt';

/** What the smallest lesson of the course pays for a run without mistakes, to measure a goal against. */
function smallestPerfectLesson({ courses, getExercisesForLesson }: TrackContent): number {
  const sizes = courses.flatMap((c) => c.units.flatMap((u) => u.lessons)).map((l) => getExercisesForLesson(l.id).length);
  return Math.min(...sizes.filter((n) => n > 0).map(maxLessonXp));
}

/**
 * The one time the app asks for a daily goal and a reminder: after the first
 * finished lesson, when the learner knows what they would be planning. Either
 * button ends it for good; both settings stay in Settings. The reminder starts
 * switched off, so the phone only asks someone who asked for it.
 */
export default function PlanSheet({ onClose }: { onClose: (denied: boolean) => void }) {
  const c = useColors();
  const { t, lang } = useLang();
  const content = useTrackContent();
  const { dailyGoalXp, reminderHour, setDailyGoalXp, setPlanOffered } = useSettingsStore();
  const [goal, setGoal] = useState(dailyGoalXp);
  const [remind, setRemind] = useState(false);
  const lessonXp = useMemo(() => smallestPerfectLesson(content), [content]);

  const save = async () => {
    setDailyGoalXp(goal);
    setPlanOffered();
    onClose(remind && (await turnRemindersOn(lang)) === 'denied');
  };

  return (
    <Sheet
      open
      onClose={() => onClose(false)}
      footer={(
        <View style={s.ways}>
          <Btn label={t.common.save} onPress={save} />
          <Btn label={t.plan.notNow} kind="outline" onPress={() => { setPlanOffered(); onClose(false); }} />
        </View>
      )}
    >
      <Txt v="lead" accessibilityRole="header">{t.plan.title}</Txt>
      <Txt color={c.ink2} style={s.sub}>{t.plan.sub(lessonXp)}</Txt>
      <Choice label={t.settings.goal} value={goal} onChange={setGoal} options={DAILY_GOAL_OPTIONS.map((xp) => ({ value: xp, label: String(xp), a11y: t.settings.goalA11y(xp) }))} />
      {Platform.OS !== 'web' && <Toggle label={t.settings.reminder} sub={t.plan.at(`${String(reminderHour).padStart(2, '0')}:00`)} value={remind} onChange={setRemind} />}
    </Sheet>
  );
}

const s = StyleSheet.create({ ways: { gap: 10 }, sub: { marginTop: 4, marginBottom: 6 } });
