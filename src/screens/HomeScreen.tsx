import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GUTTER, MAX_WIDTH } from '../theme';
import { useColors } from '../theme/themeContext';
import { useLang } from '../i18n/LanguageProvider';
import { courseTitle, lessonTitle, unitTitle } from '../i18n/content';
import { selectDailyXp, selectDueVocabIds, useProgressStore } from '../stores/progressStore';
import { useSettingsStore } from '../stores/settingsStore';
import { TaughtChrome } from '../data/chrome';
import { useChrome } from '../hooks/useChrome';
import { useNow } from '../hooks/useNow';
import { useTrackContent } from '../hooks/useTrackContent';
import { LoomUnit, nextOn, readLoom } from '../kilim/loom';
import { unitMotif } from '../kilim/motifs';
import { palette } from '../kilim/palettes';
import { RootStackParamList } from '../navigation/AppNavigator';
import Band from '../components/kilim/Band';
import Flame from '../components/kilim/Flame';
import Motif from '../components/kilim/Motif';
import UnitSheet from '../components/learn/UnitSheet';
import EmptyState from '../components/ui/EmptyState';
import FocusAwareStatusBar from '../components/ui/FocusAwareStatusBar';
import Icon from '../components/ui/Icon';
import { sentence } from '../components/ui/Ku';
import Meter from '../components/ui/Meter';
import NextStep from '../components/ui/NextStep';
import Row from '../components/ui/Row';
import Txt from '../components/ui/Txt';

type GreetKey = 'morning' | 'afternoon' | 'evening' | 'night';

/** Time of day: which taught greeting to read, and the gloss under it. */
function greetingAt(now: number): { slot: keyof TaughtChrome; key: GreetKey } {
  const h = new Date(now).getHours();
  if (h < 12) return { slot: 'homeGreetMorning', key: 'morning' };
  if (h < 17) return { slot: 'homeGreetAfternoon', key: 'afternoon' };
  if (h < 21) return { slot: 'homeGreetEvening', key: 'evening' };
  return { slot: 'homeGreetNight', key: 'night' };
}

/** What to do now, on top. The whole course, for those who want to look around, below. */
export default function HomeScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const width = Math.min(useWindowDimensions().width, MAX_WIDTH) - GUTTER * 2;
  const c = useColors();
  const { t, lang } = useLang();
  const chrome = useChrome();
  const { courses, getOrderedExercisesForLesson } = useTrackContent();
  const { displayName, streakCount, lessonProgress, vocabMastery, dailyXp, dailyXpDate, checkStreakValidity } = useProgressStore();
  const dailyGoalXp = useSettingsStore((st) => st.dailyGoalXp);
  // Re-evaluated whenever the tab gains focus, the app returns to the
  // foreground, or the day rolls over, so a screen left open overnight never
  // shows yesterday's goal, greeting, streak or review count.
  const now = useNow();
  useEffect(() => { checkStreakValidity(); }, [now, checkStreakValidity]);

  const [sheetUnit, setSheetUnit] = useState<number | null>(null);
  const loom = useMemo(() => readLoom(courses, lessonProgress), [courses, lessonProgress]);
  const next = useMemo(() => nextOn(loom), [loom]);
  const due = useMemo(() => selectDueVocabIds(vocabMastery, now).length, [vocabMastery, now]);
  const todayXp = selectDailyXp({ dailyXp, dailyXpDate }, new Date(now).toDateString());
  const goalMet = todayXp >= dailyGoalXp;
  // A flame at nought and an empty goal tell a newcomer nothing, so they wait for the first lesson.
  const begun = streakCount > 0 || todayXp > 0 || loom.some((u) => u.done > 0);

  const { slot, key } = greetingAt(now);
  const gloss = t.home.greeting[key];
  const hello = [sentence(chrome[slot]), displayName.trim().split(/\s+/)[0]].filter(Boolean).join(', ');

  const startLesson = useCallback((lessonId: string, unitId: string) => {
    setSheetUnit(null);
    navigation.navigate('Lesson', { lessonId, unitId });
  }, [navigation]);
  const review = () => navigation.navigate('Flashcard', { mode: 'review' });
  const band = (u: LoomUnit) => <Band motif={unitMotif(u.index)} palette={palette(u.index)} cells={u.lessons.map((l) => l.state)} width={width - 3} />;

  return (
    <View style={[s.page, { backgroundColor: c.wall, paddingTop: insets.top }]}>
      <FocusAwareStatusBar />
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <View style={{ width }}>
          <Txt v="heading" accessibilityRole="header">{hello || gloss}</Txt>
          {hello ? <Txt color={c.ink2}>{gloss}</Txt> : null}

          {begun && (
            <View style={s.today} accessible accessibilityLabel={`${t.home.streak(streakCount)}. ${goalMet ? t.home.goalMet : t.home.goalLeft(dailyGoalXp - todayXp)}`}>
              <Flame size={22} lit={streakCount > 0} />
              <Txt v="strong">{t.home.days(streakCount)}</Txt>
              <Meter value={todayXp / dailyGoalXp} style={s.goal} />
              {goalMet && <Icon name="check" color={c.rightInk} size={18} weight={3} />}
              <Txt v="small" color={c.ink2}>{t.home.points(todayXp, dailyGoalXp)}</Txt>
            </View>
          )}

          <View style={s.next}>
            {next ? (
              <>
                <NextStep
                  art={band(next.unit)}
                  over={t.home.lessonOf(unitTitle(next.unit.unit, lang), next.at + 1, next.unit.lessons.length)}
                  big={sentence(next.lesson.titleKu)}
                  title={lessonTitle(next.lesson, lang)}
                  note={t.stories.questions(getOrderedExercisesForLesson(next.lesson.id).length)}
                  action={t.home.start}
                  onPress={() => startLesson(next.lesson.id, next.unit.unit.id)}
                />
                {due > 0 && <Row boxed title={t.home.review(due)} sub={t.home.reviewWhy} onPress={review} accessibilityLabel={`${t.home.review(due)}. ${t.home.reviewWhy}`} />}
              </>
            ) : loom.length > 0 ? (
              <NextStep
                art={band(loom[loom.length - 1])}
                title={t.home.allDoneTitle}
                note={t.home.allDoneSub}
                action={due > 0 ? t.home.review(due) : t.words.rapid}
                onPress={() => (due > 0 ? review() : navigation.navigate('RapidFire'))}
              />
            ) : <EmptyState title={t.home.emptyTitle} message={t.home.emptySub} />}
          </View>

          {courses.map((course) => (
            <View key={course.id} style={s.course}>
              <Txt v="lead" accessibilityRole="header" style={s.courseName}>{courseTitle(course, lang)}</Txt>
              {loom.filter((u) => u.course.id === course.id).map((u) => {
                const total = u.lessons.length, title = unitTitle(u.unit, lang), ku = sentence(u.unit.titleKu);
                return (
                  <Row
                    key={u.unit.id}
                    art={<Motif name={unitMotif(u.index)} palette={palette(u.index)} width={46} mode={u.done > 0 ? 'woven' : 'bare'} />}
                    title={title}
                    sub={ku}
                    end={u.done === total ? <Icon name="check" color={c.rightInk} size={22} weight={3} /> : u.done > 0 ? <Txt v="smallStrong">{`${u.done}/${total}`}</Txt> : null}
                    locked={!u.open}
                    onPress={() => setSheetUnit(u.index)}
                    accessibilityLabel={`${t.home.unitA11y(`${title}, ${ku}`, u.done, total)}${u.open ? '' : `. ${t.unit.lockedUnit}`}`}
                  />
                );
              })}
            </View>
          ))}
        </View>
      </ScrollView>
      <UnitSheet item={sheetUnit === null ? null : loom[sheetUnit] ?? null} onClose={() => setSheetUnit(null)} onStart={startLesson} />
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1 },
  content: { alignItems: 'center', paddingTop: 14, paddingBottom: 32 },
  today: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14 },
  goal: { flex: 1, marginHorizontal: 8 },
  next: { marginTop: 18, gap: 10 },
  course: { marginTop: 36 },
  courseName: { marginBottom: 12 },
});
