import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Linking, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DEFAULT_DAILY_GOAL_XP, GUTTER, MAX_WIDTH } from '../theme';
import { useColors } from '../theme/themeContext';
import { useLang } from '../i18n/LanguageProvider';
import { courseTitle, lessonTitle, storyTitleGloss, unitTitle } from '../i18n/content';
import { selectDailyXp, selectDueVocabIds, selectStreakStatus, useProgressStore } from '../stores/progressStore';
import { useSettingsStore } from '../stores/settingsStore';
import { homeGreeting } from '../data/chrome';
import { useChrome } from '../hooks/useChrome';
import { useNow } from '../hooks/useNow';
import { useTrackContent } from '../hooks/useTrackContent';
import { LoomUnit, nextOn, readLoom } from '../kilim/loom';
import { unitMotif } from '../kilim/motifs';
import { palette } from '../kilim/palettes';
import { RootStackParamList } from '../navigation/AppNavigator';
import { dayKey } from '../utils/dates';
import { unitsAddedSince } from '../utils/unlock';
import Band from '../components/kilim/Band';
import Flame from '../components/kilim/Flame';
import Motif from '../components/kilim/Motif';
import PlanSheet from '../components/learn/PlanSheet';
import UnitSheet from '../components/learn/UnitSheet';
import { restoreRun } from '../components/lesson/draft';
import AskSheet from '../components/ui/AskSheet';
import Btn from '../components/ui/Btn';
import EmptyState from '../components/ui/EmptyState';
import FocusAwareStatusBar from '../components/ui/FocusAwareStatusBar';
import Icon from '../components/ui/Icon';
import { sentence } from '../components/ui/Ku';
import Meter from '../components/ui/Meter';
import NextStep from '../components/ui/NextStep';
import Row from '../components/ui/Row';
import Txt from '../components/ui/Txt';

/** Finished lessons, about two units of them, after which nobody is asked for a daily goal any more. */
const PLAN_OFFER_UNTIL = 8;

/** What to do now, on top. The whole course, for those who want to look around, below. */
export default function HomeScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const width = Math.min(useWindowDimensions().width, MAX_WIDTH) - GUTTER * 2;
  const c = useColors();
  const { t, lang } = useLang();
  const chrome = useChrome();
  const { courses, stories, getOrderedExercisesForLesson } = useTrackContent();
  const progress = useProgressStore();
  const { displayName, lessonProgress, lessonDrafts, vocabMastery, completedStories, recovery, checkStreakValidity } = progress;
  const settings = useSettingsStore();
  // Re-evaluated whenever the tab gains focus, the app returns to the
  // foreground, or the day rolls over, so a screen left open overnight never
  // shows yesterday's goal, greeting, streak or review count.
  const now = useNow();
  useEffect(() => { checkStreakValidity(); }, [now, checkStreakValidity]);

  const [sheetUnit, setSheetUnit] = useState<number | null>(null);
  const [asking, setAsking] = useState<'plan' | 'permission' | null>(null);
  const loom = useMemo(() => readLoom(courses, lessonProgress), [courses, lessonProgress]);
  const next = useMemo(() => nextOn(loom), [loom]);
  const added = useMemo(() => {
    const { isLessonCompleted, isLessonPassed } = useProgressStore.getState();
    return new Set(unitsAddedSince(isLessonCompleted, isLessonPassed, courses).map((u) => u.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the two functions read lessonProgress
  }, [courses, lessonProgress]);
  const due = useMemo(() => selectDueVocabIds(vocabMastery, now).length, [vocabMastery, now]);
  const streak = selectStreakStatus(progress, now);
  const todayXp = selectDailyXp(progress, dayKey(new Date(now)));
  const goal = settings.dailyGoalXp;
  const goalMet = todayXp >= goal;
  // A flame at nought and an empty goal tell a newcomer nothing, so they wait for the first lesson.
  const begun = streak.count > 0 || todayXp > 0 || loom.some((u) => u.done > 0);
  const untouched = !loom.some((u) => u.lessons.some((l) => l.skipped || l.state === 'woven' || l.state === 'perfect'));

  // Asked at the start of the way only. Settings saved before there was a question do
  // not say that it was answered, but whoever chose a goal, has reminders or has come
  // further than the first lessons (of either variety) has a plan of their own.
  const finished = [progress, ...Object.values(progress.inactiveTracks)].flatMap((track) => Object.values(track.lessonProgress)).filter((l) => l.completed).length;
  const offerPlan = finished > 0 && finished <= PLAN_OFFER_UNTIL && settings.hydrated && !settings.planOffered
    && goal === DEFAULT_DAILY_GOAL_XP && !settings.notificationsEnabled && !settings.remindersWanted;

  const { taught, key } = homeGreeting(chrome, new Date(now).getHours());
  const gloss = t.home.greeting[key];
  const hello = [taught && sentence(taught), displayName.trim().split(/\s+/)[0]].filter(Boolean).join(', ');

  const startLesson = useCallback((lessonId: string, unitId: string, resume?: boolean) => {
    setSheetUnit(null);
    navigation.navigate('Lesson', { lessonId, unitId, resume });
  }, [navigation]);
  const review = () => navigation.navigate('Flashcard', { mode: 'review' });
  const band = (u: LoomUnit) => <Band motif={unitMotif(u.look)} palette={palette(u.look)} cells={u.lessons.map((l) => l.state)} width={width - 3} />;

  /** The lesson was left halfway: the question it goes on with. */
  const halfway = next && restoreRun(lessonDrafts[next.lesson.id], getOrderedExercisesForLesson(next.lesson.id));

  // With no lesson left to offer, the best of everything else there is to do.
  const instead = () => {
    const skipped = loom.flatMap((u) => u.lessons.map((l) => ({ ...l, unit: u.unit }))).find((l) => l.skipped);
    const story = stories.find((x) => !completedStories[x.id]);
    if (due > 0) return { note: `${t.home.reviewWhy}.`, action: t.home.review(due), go: review };
    if (skipped) return { note: `${unitTitle(skipped.unit, lang)}: ${lessonTitle(skipped.lesson, lang)}`, action: t.home.skippedLesson, go: () => startLesson(skipped.lesson.id, skipped.unit.id) };
    if (story) return { note: `${story.title}: ${storyTitleGloss(story, lang)}`, action: t.home.readStory, go: () => navigation.navigate('Story', { storyId: story.id }) };
    return { note: t.words.rapidWhy, action: t.words.rapid, go: () => navigation.navigate('RapidFire') };
  };
  const allDone = () => {
    const { note, action, go } = instead();
    return <NextStep art={band(loom[loom.length - 1])} title={loom.every((u) => u.done === u.lessons.length) ? t.home.allDoneTitle : t.home.allBehindTitle} note={note} action={action} onPress={go} />;
  };

  return (
    <View style={[s.page, { backgroundColor: c.wall, paddingTop: insets.top }]}>
      <FocusAwareStatusBar />
      {/* Another variety, or a fresh start, is another course and opens at its top. */}
      <ScrollView key={`${progress.activeTrack}-${untouched}`} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <View style={{ width }}>
          <Txt v="heading" accessibilityRole="header">{hello || gloss}</Txt>
          {hello ? <Txt color={c.ink2}>{gloss}</Txt> : null}

          {begun && (
            <View style={s.today} accessible accessibilityLabel={`${t.home.streak(streak.count)}. ${goalMet ? t.home.goalMet : t.home.goalLeft(goal - todayXp)}`}>
              <Flame size={22} lit={streak.count > 0} />
              <Txt v="strong">{t.home.days(streak.count)}</Txt>
              <Meter value={todayXp / goal} style={s.goal} />
              {goalMet && <Icon name="check" color={c.rightInk} size={18} weight={3} />}
              <Txt v="small" color={c.ink2}>{t.home.points(todayXp, goal)}</Txt>
            </View>
          )}
          {streak.kind === 'rescue' && <Txt style={s.news}>{t.home.rescue(streak.count)}</Txt>}
          {streak.forgaveYesterday && <Txt color={c.ink2} style={s.news}>{t.home.forgiven}</Txt>}

          <View style={s.next}>
            {next ? (
              <NextStep
                art={band(next.unit)}
                over={t.home.lessonOf(unitTitle(next.unit.unit, lang), next.at + 1, next.unit.lessons.length)}
                big={sentence(next.lesson.titleKu)}
                title={lessonTitle(next.lesson, lang)}
                note={halfway ? t.home.halfway(halfway.index + 1, halfway.queue.length) : t.stories.questions(getOrderedExercisesForLesson(next.lesson.id).length)}
                action={halfway ? t.common.continue : t.home.start}
                onPress={() => startLesson(next.lesson.id, next.unit.unit.id, true)}
              />
            ) : loom.length > 0 ? allDone() : <EmptyState title={t.home.emptyTitle} message={t.home.emptySub} />}
            {due > 0 && next && <Row boxed title={t.home.review(due)} sub={t.home.reviewWhy} onPress={review} accessibilityLabel={`${t.home.review(due)}. ${t.home.reviewWhy}`} />}
            {untouched && next && <Row boxed title={t.home.placement} sub={t.home.placementSub} onPress={() => navigation.navigate('Placement')} accessibilityLabel={`${t.home.placement} ${t.home.placementSub}`} />}
            {offerPlan && <Row boxed title={t.home.plan} sub={t.home.planSub} onPress={() => setAsking('plan')} accessibilityLabel={`${t.home.plan}. ${t.home.planSub}`} />}
          </View>

          {courses.map((course) => (
            <View key={course.id} style={s.course}>
              <Txt v="lead" accessibilityRole="header" style={s.courseName}>{courseTitle(course, lang)}</Txt>
              {loom.filter((u) => u.course.id === course.id).map((u) => {
                const total = u.lessons.length, title = unitTitle(u.unit, lang), ku = sentence(u.unit.titleKu);
                const state = u.done === total ? '' : u.done > 0 ? `${u.done}/${total}` : added.has(u.unit.id) ? t.home.added : u.passed ? t.home.skipped : '';
                return (
                  <Row
                    key={u.unit.id}
                    art={<Motif name={unitMotif(u.look)} palette={palette(u.look)} width={46} mode={u.done > 0 ? 'woven' : 'bare'} />}
                    title={title}
                    sub={ku}
                    end={u.done === total ? <Icon name="check" color={c.rightInk} size={22} weight={3} /> : state ? <Txt v="smallStrong">{state}</Txt> : null}
                    locked={!u.open}
                    onPress={() => setSheetUnit(u.index)}
                    accessibilityLabel={[t.home.unitA11y(`${title}, ${ku}`, u.done, total), added.has(u.unit.id) && t.home.added, u.done === 0 && u.passed && t.home.skipped].filter(Boolean).join('. ')}
                  />
                );
              })}
            </View>
          ))}
        </View>
      </ScrollView>

      <UnitSheet loom={loom} at={sheetUnit} onGo={setSheetUnit} onClose={() => setSheetUnit(null)} onStart={startLesson} />
      {asking === 'plan' && <PlanSheet onClose={(denied) => setAsking(denied ? 'permission' : null)} />}
      {asking === 'permission' && (
        <AskSheet title={t.settings.permTitle} message={t.settings.permMessage} onClose={() => setAsking(null)}>
          <Btn label={t.settings.openSettings} onPress={() => { setAsking(null); Linking.openSettings().catch(() => {}); }} />
          <Btn label={t.common.cancel} kind="outline" onPress={() => setAsking(null)} />
        </AskSheet>
      )}
      {recovery && (
        <AskSheet
          title={t.trouble.crashTitle}
          message={recovery === 'backup' ? t.trouble.recoveredBackup : t.trouble.recoveredEmpty}
          onClose={() => {
            useProgressStore.setState({ recovery: null });
            // Written over the damaged save, whose copy was put aside, so the next start finds nothing to report.
            progress.saveToStorage();
          }}
        >
          <Btn label={t.common.continue} onPress={() => { useProgressStore.setState({ recovery: null }); progress.saveToStorage(); }} />
        </AskSheet>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1 },
  content: { alignItems: 'center', paddingTop: 14, paddingBottom: 32 },
  today: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14 },
  goal: { flex: 1, marginHorizontal: 8 },
  news: { marginTop: 10 },
  next: { marginTop: 18, gap: 10 },
  course: { marginTop: 36 },
  courseName: { marginBottom: 12 },
});
