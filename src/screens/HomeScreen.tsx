import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, useWindowDimensions } from 'react-native';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import FocusAwareStatusBar from '../components/ui/FocusAwareStatusBar';
import { COLORS, DEFAULT_DAILY_GOAL_XP, SPACING, RADIUS, FONT_SIZE, ThemeColors } from '../theme';
import { useColors } from '../theme/ThemeProvider';
import { legibleOn } from '../theme/contrast';
import { useLang } from '../i18n/LanguageProvider';
import { courseTitle, lessonTitle, storyTitleGloss, unitTitle, vocabGloss } from '../i18n/content';
import { useProgressStore, selectDailyXp, selectDueVocabIds, selectStreakStatus } from '../stores/progressStore';
import { useSettingsStore } from '../stores/settingsStore';
import { CM_HOME_KEY } from '../stores/onboardingStore';
import type { Unit } from '../data/types';
import { bilingualKicker } from '../data/chrome';
import { useTrackContent } from '../hooks/useTrackContent';
import { useChrome } from '../hooks/useChrome';
import { useCoachMarks } from '../hooks/useCoachMarks';
import { useNow } from '../hooks/useNow';
import { RootStackParamList } from '../navigation/AppNavigator';
import { KilimDiamond } from '../components/ui/KurdishDecorations';
import CoachMark, { CoachStep } from '../components/ui/CoachMark';
import ActionCard from '../components/home/ActionCard';
import GoalCard from '../components/home/GoalCard';
import HomeHeader from '../components/home/HomeHeader';
import LockedUnitDialog from '../components/home/LockedUnitDialog';
import NothingNextCard, { NextStep } from '../components/home/NothingNextCard';
import NoticeCard from '../components/home/NoticeCard';
import PlanCard from '../components/home/PlanCard';
import UnitCard from '../components/home/UnitCard';
import { lockReason } from '../components/home/lockReason';
import { restoreRun } from '../components/lesson/draft';
import { dayKey } from '../utils/dates';
import { toIconName } from '../utils/icons';
import { wordOfDay } from '../utils/notifications';
import { isUnitUnlocked, isUnitUnlockedById, nextLesson, unitsAddedSince } from '../utils/unlock';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

/** Finished lessons, about two units of them, after which nobody is asked for a daily goal any more. */
const PLAN_OFFER_UNTIL = 8;

// Course accents: Newroz ember, Kurdish green, Kurdistan-flag red.
const COURSE_ACCENTS = [COLORS.fire[600], COLORS.kurdish[600], '#C92A39'];
const accentOf = (courseIndex: number) => COURSE_ACCENTS[courseIndex % COURSE_ACCENTS.length];

const COACH_LOOK: Pick<CoachStep, 'icon' | 'align'> = { icon: 'school', align: 'center' };

export default function HomeScreen() {
  const navigation = useNavigation<NavProp>();
  const isFocused = useIsFocused();
  const insets = useSafeAreaInsets();
  const { height, fontScale } = useWindowDimensions();
  const c = useColors();
  const { t, lang } = useLang();
  const s = useMemo(() => makeStyles(c), [c]);
  const progress = useProgressStore();
  const { checkStreakValidity, isLessonCompleted, isLessonPassed, vocabMastery, recovery } = progress;
  const settings = useSettingsStore();
  const content = useTrackContent();
  const { courses, stories, vocabulary } = content;
  const chrome = useChrome();
  const [locked, setLocked] = useState<{ unit: Unit; lock: Unit } | null>(null);
  // Re-evaluated whenever the tab gains focus, the app returns to the
  // foreground, or the day rolls over, so a screen left open overnight never
  // shows yesterday's goal, greeting, streak or review count.
  const now = useNow();

  useEffect(() => { checkStreakValidity(); }, [now, checkStreakValidity]);

  const dueCount = useMemo(() => selectDueVocabIds(vocabMastery, now).length, [vocabMastery, now]);
  const streak = selectStreakStatus(progress, now);
  const lessons = useMemo(
    () => courses.flatMap((course) => course.units.flatMap((unit) => unit.lessons.map((lesson) => ({ course, unit, lesson })))),
    [courses],
  );
  const upNext = nextLesson(isLessonPassed, courses);
  const next = upNext && lessons.find((l) => l.lesson.id === upNext.lessonId);
  const halfwayIn = (lessonId: string) => {
    const run = restoreRun(progress.lessonDrafts[lessonId], content.getOrderedExercisesForLesson(lessonId));
    return run ? t.lesson.halfway(run.index + 1, run.queue.length) : '';
  };
  const halfwayText = next ? halfwayIn(next.lesson.id) : '';
  const untouched = !lessons.some((l) => isLessonPassed(l.lesson.id));
  // Asked at the start of the way only. Settings saved before there was a question do
  // not say that it was answered, but whoever chose a goal, has reminders or has come
  // further than the first lessons (of either variety) has a plan of their own.
  const finished = [progress, ...Object.values(progress.inactiveTracks)]
    .flatMap((track) => Object.values(track.lessonProgress)).filter((l) => l.completed).length;
  const offerPlan = finished > 0 && finished <= PLAN_OFFER_UNTIL
    && settings.hydrated && !settings.planOffered && settings.dailyGoalXp === DEFAULT_DAILY_GOAL_XP
    && !settings.notificationsEnabled && !settings.remindersWanted;
  const word = wordOfDay(new Date(now), vocabulary);
  const wordArabic = word && content.getArabicForm(word.id);

  // Home lies under the first lesson of a new learner, so the tip waits until it is seen.
  const coach = useCoachMarks(CM_HOME_KEY, t.home.coach.length, isFocused && lessons.length > 0);

  // From a locked unit the way leads to the one that opens it. Only while that one
  // is locked too does it lead to where the learner is.
  const opener = locked && isUnitUnlockedById(locked.lock.id, isLessonPassed, courses)
    ? lessons.find((l) => l.unit.id === locked.lock.id)
    : next;

  const openUnit = (unitId: string, courseId: string) => navigation.navigate('Unit', { unitId, courseId });
  const openReview = () => navigation.navigate('Flashcard', { mode: 'review' });
  const doneIn = (unit: Unit) => unit.lessons.filter((l) => isLessonCompleted(l.id)).length;
  const added = unitsAddedSince(isLessonCompleted, isLessonPassed, courses);
  const progressIn = (unit: Unit) => {
    const count = t.home.unitProgress(doneIn(unit), unit.lessons.length);
    return added.includes(unit) ? t.home.unitAdded(count) : count;
  };

  // With no lesson left to offer, everything else there is to do.
  const stepsWithoutLesson = (): NextStep[] => {
    const story = stories.find((st) => !progress.completedStories[st.id]);
    const skipped = lessons.find((l) => !isLessonCompleted(l.lesson.id));
    return [
      dueCount > 0 && { icon: 'albums' as const, title: t.review.title, sub: t.review.due(dueCount), onPress: openReview },
      skipped && {
        icon: 'school' as const,
        title: t.home.skippedLesson,
        sub: [`${unitTitle(skipped.unit, lang)}: ${lessonTitle(skipped.lesson, lang)}`, halfwayIn(skipped.lesson.id)].filter(Boolean).join('. '),
        onPress: () => navigation.navigate('Lesson', { lessonId: skipped.lesson.id, unitId: skipped.unit.id }),
      },
      story && {
        icon: 'book' as const,
        title: t.home.nextStory,
        sub: `${story.title}, ${storyTitleGloss(story, lang)}`,
        onPress: () => navigation.navigate('Story', { storyId: story.id }),
      },
      vocabulary.length > 0 && {
        icon: 'flash' as const, title: t.marathon.title, sub: t.marathon.bannerSub, onPress: () => navigation.navigate('RapidFire'),
      },
    ].filter((step) => !!step);
  };

  const header = (topInset: number) => (
    <HomeHeader
      hour={new Date(now).getHours()}
      name={progress.displayName.trim().split(' ')[0]}
      totalXp={progress.totalXp}
      level={progress.currentLevel}
      streak={streak.count}
      topInset={topInset}
    />
  );
  // Large text or a small phone leaves too little of the course under a header
  // that stays, so there it scrolls away and only the status bar keeps its strip.
  const headerScrolls = fontScale > 1.3 || height < 700;

  return (
    <View style={s.container}>
      <FocusAwareStatusBar barStyle="light-content" />
      {headerScrolls ? <View style={{ height: insets.top, backgroundColor: c.headerGradient[0] }} /> : header(insets.top)}

      {/* Another variety or a fresh start is another list, so it opens at its top
          and not where the last one was left, among units that are locked now. */}
      <ScrollView key={`${progress.activeTrack}-${untouched}`} style={s.scroll} showsVerticalScrollIndicator={false}>
        {headerScrolls && header(0)}
        <View style={s.content}>
          {recovery && (
            <NoticeCard
              icon="information-circle"
              text={t.storage.recovered[recovery]}
              onClose={() => {
                useProgressStore.setState({ recovery: null });
                // Written over the damaged save, whose copy was put aside, so the
                // next start finds nothing to report.
                progress.saveToStorage();
              }}
            />
          )}
          {streak.kind === 'rescue' && <NoticeCard icon="flame" text={t.home.streakRescue(streak.count)} />}
          {streak.forgaveYesterday && <NoticeCard icon="flame" text={t.home.streakForgiven} />}

          <GoalCard xp={selectDailyXp(progress, dayKey(new Date(now)))} goal={settings.dailyGoalXp} />

          {next ? (
            <ActionCard
              icon={toIconName(next.unit.icon)}
              color={accentOf(courses.indexOf(next.course))}
              kicker={bilingualKicker(chrome.homeContinueKicker, t.home.continueKicker)}
              title={next.unit.titleKu}
              sub={`${unitTitle(next.unit, lang)}: ${lessonTitle(next.lesson, lang)}`}
              onPress={() => navigation.navigate('Lesson', { lessonId: next.lesson.id, unitId: next.unit.id })}
              accessibilityLabel={`${t.common.continue}. ${next.unit.titleKu}, ${unitTitle(next.unit, lang)}: ${lessonTitle(next.lesson, lang)}. ${halfwayText ? `${halfwayText}. ` : ''}${progressIn(next.unit)}`}
            >
              {halfwayText ? <Text style={s.halfway}>{halfwayText}</Text> : null}
              <View style={s.barBg}>
                <View style={[s.barFill, { width: `${Math.max(3, (doneIn(next.unit) / next.unit.lessons.length) * 100)}%`, backgroundColor: accentOf(courses.indexOf(next.course)) }]} />
              </View>
              <Text style={s.barText}>{progressIn(next.unit)}</Text>
            </ActionCard>
          ) : lessons.length > 0 ? (
            <NothingNextCard
              icon="trophy"
              color={c.fire[500]}
              kicker={bilingualKicker(chrome.homeAllDoneKicker, t.home.allDoneKicker)}
              title={chrome.homeAllDoneTitle}
              sub={lessons.every((l) => isLessonCompleted(l.lesson.id)) ? t.home.allDoneSub : t.home.allBehindSub}
              steps={stepsWithoutLesson()}
            />
          ) : (
            // An unauthored track has no next lesson either, and must not read as finished.
            <NothingNextCard
              icon="construct"
              color={c.gray[500]}
              kicker={bilingualKicker(chrome.homeEmptyKicker, t.home.emptyTrackKicker)}
              title={chrome.homeEmptyTitle}
              sub={t.home.emptyTrackSub}
            />
          )}

          {offerPlan && <PlanCard content={content} />}

          {untouched && lessons.length > 0 && (
            <ActionCard
              icon="compass"
              color={COLORS.kurdish[600]}
              title={t.placement.offerTitle}
              sub={t.placement.offerSub}
              onPress={() => navigation.navigate('Placement')}
            />
          )}

          {/* Spaced repetition: the words that are due. With no lesson left, the card above has it. */}
          {dueCount > 0 && next && (
            <ActionCard
              icon="albums"
              color={COLORS.kurdish[600]}
              kicker={bilingualKicker(chrome.homeReviewKicker, t.review.kicker)}
              title={t.review.title}
              sub={t.review.due(dueCount)}
              onPress={openReview}
            />
          )}

          {word && (
            <ActionCard
              icon="sunny"
              color={COLORS.fire[600]}
              kicker={t.home.wordOfDayKicker}
              title={word.wordKu}
              sub={[wordArabic, vocabGloss(word, lang)].filter(Boolean).join(' · ')}
              onPress={() => navigation.navigate('Flashcard', { theme: word.theme, vocabId: word.id })}
              accessibilityLabel={`${t.home.wordOfDayKicker}: ${word.wordKu}, ${vocabGloss(word, lang)}`}
              accessibilityHint={t.home.wordOfDayHint}
            />
          )}

          {courses.map((course, ci) => {
            const accent = accentOf(ci);
            return (
              <View key={course.id} style={s.courseBlock}>
                <View style={s.courseHeader} accessible accessibilityRole="header" accessibilityLabel={`${courseTitle(course, lang)}, ${course.titleKu}`}>
                  <KilimDiamond size={20} color={accent} />
                  <View style={s.courseTitleArea}>
                    <Text style={[s.courseTitle, { color: legibleOn(accent, c.cream[50]) }]}>{courseTitle(course, lang)}</Text>
                    <Text style={s.courseKu}>{course.titleKu}</Text>
                  </View>
                </View>
                {course.units.map((unit, ui) => {
                  const lock = isUnitUnlocked(ci, ui, isLessonPassed, courses) ? undefined : lockReason(ci, ui, courses);
                  return (
                    <UnitCard
                      key={unit.id}
                      unit={unit}
                      accent={accent}
                      done={doneIn(unit)}
                      passed={unit.lessons.every((l) => isLessonPassed(l.id))}
                      added={added.includes(unit)}
                      lock={lock}
                      onPress={() => (lock ? setLocked({ unit, lock }) : openUnit(unit.id, course.id))}
                    />
                  );
                })}
              </View>
            );
          })}
        </View>
      </ScrollView>

      <LockedUnitDialog
        locked={locked}
        goTo={opener?.unit}
        onGo={() => {
          setLocked(null);
          if (opener) openUnit(opener.unit.id, opener.course.id);
        }}
        onClose={() => setLocked(null)}
      />
      <CoachMark
        visible={coach.visible && isFocused}
        steps={t.home.coach.map((step) => ({ ...COACH_LOOK, ...step }))}
        step={coach.step}
        onNext={coach.next}
        onSkip={coach.skip}
      />
    </View>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.cream[50] },
  scroll: { flex: 1 },
  content: { width: '100%', maxWidth: 640, alignSelf: 'center', paddingHorizontal: SPACING.md, paddingTop: SPACING.md, paddingBottom: SPACING.xl },

  barBg: { height: 6, backgroundColor: c.gray[200], borderRadius: RADIUS.full, overflow: 'hidden', marginTop: SPACING.md },
  barFill: { height: '100%', borderRadius: RADIUS.full },
  halfway: { fontSize: FONT_SIZE.xs, fontWeight: '700', color: c.fireText, marginTop: SPACING.sm },
  barText: { fontSize: FONT_SIZE.xs, fontWeight: '700', color: c.gray[500], marginTop: 6 },

  courseBlock: { marginTop: SPACING.sm, marginBottom: SPACING.md },
  courseHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.sm, paddingLeft: 4, gap: SPACING.sm },
  courseTitleArea: { flex: 1 },
  courseTitle: { fontSize: FONT_SIZE.md, fontWeight: '800', letterSpacing: -0.3 },
  courseKu: { fontSize: FONT_SIZE.sm, color: c.gray[500], marginTop: 1 },
});
