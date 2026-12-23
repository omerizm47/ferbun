import React, { useCallback, useMemo, useRef, useState } from 'react';
import { StatusBar, StyleSheet, Text, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SPACING, RADIUS, FONT_SIZE, ThemeColors } from '../theme';
import { useTheme } from '../theme/ThemeProvider';
import { useLang } from '../i18n/LanguageProvider';
import { lessonTitle } from '../i18n/content';
import { LessonResult, useProgressStore } from '../stores/progressStore';
import { CM_LESSON_KEY } from '../stores/onboardingStore';
import type { Exercise, Lesson } from '../data/types';
import { useTrackContent } from '../hooks/useTrackContent';
import { useChrome } from '../hooks/useChrome';
import { useCoachMarks } from '../hooks/useCoachMarks';
import { RootStackParamList } from '../navigation/AppNavigator';
import { haptics } from '../utils/haptics';
import { playSound } from '../utils/sounds';
import { lessonScore, lessonXp } from '../utils/lessonScoring';
import AnimatedProgressBar from '../components/ui/AnimatedProgressBar';
import CelebrationOverlay, { Celebration, celebrationsFor } from '../components/ui/CelebrationOverlay';
import CoachMark, { CoachStep } from '../components/ui/CoachMark';
import EmptyState from '../components/ui/EmptyState';
import { NewrozFlame } from '../components/ui/KurdishDecorations';
import { AnswerHandler } from '../components/exercises/answerTypes';
import FillBlankExercise from '../components/exercises/FillBlankExercise';
import MatchPairsExercise from '../components/exercises/MatchPairsExercise';
import MultipleChoiceExercise from '../components/exercises/MultipleChoiceExercise';
import TranslationExercise from '../components/exercises/TranslationExercise';
import TrueFalseExercise from '../components/exercises/TrueFalseExercise';
import WordOrderExercise from '../components/exercises/WordOrderExercise';
import WritingExercise from '../components/exercises/WritingExercise';
import LessonFeedback from '../components/lesson/LessonFeedback';
import LessonFinish from '../components/lesson/LessonFinish';
import LessonHeader from '../components/lesson/LessonHeader';
import ResumeLesson from '../components/lesson/ResumeLesson';
import TeachPhase from '../components/lesson/TeachPhase';
import { restoreRun, Run, toDraft } from '../components/lesson/draft';
import { Missed, missedMeanings, missedWords } from '../components/lesson/missed';
import { Ending, endingOf, isReviewLesson, lessonCards, WhatNext, whatNext } from '../components/lesson/path';
import { COMBO_SHOWN, useLessonSession } from '../components/lesson/useLessonSession';

type NavProp = NativeStackNavigationProp<RootStackParamList>;
type RoutePropType = RouteProp<RootStackParamList, 'Lesson'>;

const LESSON_COACH_CONFIG: { icon: CoachStep['icon']; align: CoachStep['align'] }[] = [
  { icon: 'bulb', align: 'center' },
  { icon: 'speedometer', align: 'top' },
];

export default function LessonScreen() {
  const navigation = useNavigation<NavProp>();
  const { lessonId } = useRoute<RoutePropType>().params;
  const insets = useSafeAreaInsets();
  const { getLessonById, getOrderedExercisesForLesson } = useTrackContent();
  const { colors: c, scheme } = useTheme();
  const { t, lang } = useLang();
  const chrome = useChrome();
  const styles = useMemo(() => makeStyles(c), [c]);

  const lesson = getLessonById(lessonId);
  const exercises = useMemo(() => getOrderedExercisesForLesson(lessonId), [getOrderedExercisesForLesson, lessonId]);

  if (lesson && exercises.length > 0) return <LessonEntry key={lessonId} lesson={lesson} exercises={exercises} />;

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <StatusBar barStyle={scheme === 'dark' ? 'light-content' : 'dark-content'} />
      <EmptyState
        icon={lesson ? 'construct-outline' : 'school-outline'}
        titleKu={lesson ? chrome.lessonComingSoonTitle : chrome.lessonNotFoundTitle}
        title={lesson ? t.lesson.comingSoonTitle : t.lesson.notFoundTitle}
        message={lesson ? t.lesson.comingSoonMessage(lessonTitle(lesson, lang)) : t.lesson.notFoundMessage}
        actionLabel={t.common.goBack}
        onAction={() => navigation.goBack()}
      />
    </View>
  );
}

/** Opens a lesson: at once, or with a question when it was left halfway. */
function LessonEntry({ lesson, exercises }: { lesson: Lesson; exercises: Exercise[] }) {
  const navigation = useNavigation<NavProp>();
  const insets = useSafeAreaInsets();
  const { scheme } = useTheme();
  const { lang } = useLang();
  // Read once: every answer from here on changes it.
  const [halfway] = useState(() => restoreRun(useProgressStore.getState().lessonDrafts[lesson.id], exercises));
  const [choice, setChoice] = useState<'resume' | 'fresh' | null>(halfway ? null : 'fresh');

  if (halfway && !choice) {
    return (
      <>
        <StatusBar barStyle={scheme === 'dark' ? 'light-content' : 'dark-content'} />
        <ResumeLesson
          title={lessonTitle(lesson, lang)}
          at={halfway.index + 1}
          of={halfway.queue.length}
          onResume={() => setChoice('resume')}
          onStartOver={() => {
            useProgressStore.getState().saveLessonDraft(lesson.id, null);
            setChoice('fresh');
          }}
          onClose={() => navigation.goBack()}
          topInset={insets.top}
          bottomInset={insets.bottom}
        />
      </>
    );
  }
  return <LessonRun lesson={lesson} exercises={exercises} from={choice === 'resume' ? halfway : undefined} />;
}

interface Finish {
  score: number;
  result: LessonResult;
  next: WhatNext;
  ending: Ending | null;
}

/** One run through a lesson: its words, its exercises, its result. `from` goes on with one that was left. */
function LessonRun({ lesson, exercises, from }: { lesson: Lesson; exercises: Exercise[]; from?: Run }) {
  const navigation = useNavigation<NavProp>();
  const insets = useSafeAreaInsets();
  const content = useTrackContent();
  const { colors: c, scheme } = useTheme();
  const { t, lang } = useLang();
  const styles = useMemo(() => makeStyles(c), [c]);
  const unit = content.getUnitById(lesson.unitId);

  // What the learner had done when they came in. Read once: this run changes it.
  const [before] = useState(() => useProgressStore.getState().lessonProgress[lesson.id]);
  const completedBefore = !!before?.completed;
  const [cards] = useState(() => {
    const { isLessonPassed, vocabMastery } = useProgressStore.getState();
    return lessonCards(lesson.id, content.getLessonTeachCards(lesson.id, lang), content, {
      completed: completedBefore, isPassed: isLessonPassed, deck: vocabMastery,
    });
  });

  const [phase, setPhase] = useState<'teach' | 'practice'>(!from && cards.length > 0 ? 'teach' : 'practice');
  const [headerHeight, setHeaderHeight] = useState(0);
  const [finish, setFinish] = useState<Finish | null>(null);
  const [celebrations, setCelebrations] = useState<Celebration[]>([]);
  // Two quick taps on the last Continue must not complete the lesson twice.
  const finished = useRef(false);

  // Each miss goes to the review deck when it happens, and each answer into the
  // draft. Leaving halfway, or the phone closing the app, then loses neither.
  const noteMiss = useCallback((miss: Missed) => {
    useProgressStore.getState().noteMissedWords(missedWords(miss, lang, content.vocabulary));
  }, [lang, content]);
  const saveRun = useCallback((run: Run) => {
    useProgressStore.getState().saveLessonDraft(lesson.id, toDraft(run));
  }, [lesson.id]);
  const session = useLessonSession(exercises, noteMiss, saveRun, from);
  const { exercise, verdict, missed, maxCombo } = session;

  const complete = () => {
    if (finished.current) return;
    finished.current = true;
    const store = useProgressStore.getState();
    const score = lessonScore(exercises.length, missed.length);
    const result = store.completeLesson(lesson.id, score, lessonXp(score, maxCombo), maxCombo, {
      taught: cards.map((card) => ({ ku: card.ku, gloss: card.en })),
      missed: [], // noted when they happened
    });
    const queue = celebrationsFor(result);
    playSound('success');
    // Each celebration brings its own vibration.
    if (queue.length === 0) haptics.success();
    setCelebrations(queue);
    const next = whatNext(lesson.id, store.isLessonPassed, content.courses);
    setFinish({ score, result, next, ending: endingOf(lesson.id, score, before, next, content.courses) });
  };

  const handleContinue = () => {
    const moved = session.advance();
    if (moved) {
      haptics.medium();
      playSound('click');
    } else if (moved === false) {
      complete();
    }
  };

  const coach = useCoachMarks(CM_LESSON_KEY, LESSON_COACH_CONFIG.length);
  const coachSteps = LESSON_COACH_CONFIG.map((cfg, i) => ({ ...cfg, ...t.lesson.coach[i] }));

  const statusBar = <StatusBar barStyle={scheme === 'dark' ? 'light-content' : 'dark-content'} />;

  // Milestones play first; the result and its entrance follow once they are dismissed.
  if (finish && celebrations.length > 0) {
    return (
      <View style={[styles.container, styles.celebrating]}>
        <CelebrationOverlay celebration={celebrations[0]} onDismiss={() => setCelebrations((queue) => queue.slice(1))} />
      </View>
    );
  }

  if (finish) {
    const { next } = finish;
    const goNext = () => {
      if (next.kind === 'lesson') navigation.replace('Lesson', { lessonId: next.lesson.id, unitId: next.unit.id });
      else if (next.kind === 'unit') navigation.popTo('Unit', { unitId: next.unit.id, courseId: next.unit.courseId });
      else navigation.replace('Flashcard', { mode: 'review' });
    };
    const goToUnit = () => {
      if (unit) navigation.popTo('Unit', { unitId: unit.id, courseId: unit.courseId });
      else navigation.goBack();
    };
    return (
      <>
        {statusBar}
        <LessonFinish
          score={finish.score}
          correct={exercises.length - missed.length}
          total={exercises.length}
          maxCombo={maxCombo}
          result={finish.result}
          review={missedMeanings(missed, lang, content.vocabulary)}
          unit={unit}
          next={next}
          ending={finish.ending}
          onRetry={() => navigation.replace('Lesson', { lessonId: lesson.id, unitId: lesson.unitId })}
          onNext={goNext}
          onUnit={goToUnit}
          topInset={insets.top}
          bottomInset={insets.bottom}
        />
      </>
    );
  }

  if (phase === 'teach') {
    return (
      <>
        {statusBar}
        <TeachPhase
          title={lessonTitle(lesson, lang)}
          cards={cards}
          recall={completedBefore || isReviewLesson(lesson)}
          onStart={() => setPhase('practice')}
          onClose={() => navigation.goBack()}
          topInset={insets.top}
          bottomInset={insets.bottom}
        />
      </>
    );
  }

  if (!exercise) return null;
  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {statusBar}
      <LessonHeader
        onClose={() => navigation.goBack()}
        closeLabel={t.lesson.closeLessonA11y}
        onLayout={(e) => setHeaderHeight(e.nativeEvent.layout.height)}
      >
        <AnimatedProgressBar
          style={styles.progress}
          progress={session.solved / exercises.length}
          height={10}
          fillColor={c.fire[500]}
          minFill={0.02}
          valueText={`${session.solved} / ${exercises.length}`}
        />
        {session.combo >= COMBO_SHOWN ? (
          // A new key for each count, so the badge pops again.
          <Animated.View
            key={session.combo}
            entering={ZoomIn.duration(200)}
            style={styles.combo}
            accessible
            accessibilityLabel={t.lesson.comboKicker(session.combo)}
          >
            <NewrozFlame size={20} intensity={2} />
            <Text style={styles.comboText} maxFontSizeMultiplier={1.5}>{session.combo}</Text>
          </Animated.View>
        ) : null}
        <Text style={styles.counter} maxFontSizeMultiplier={1.5}>{session.index + 1}/{session.asked}</Text>
      </LessonHeader>

      <View key={`${session.index}-${exercise.id}`} style={[styles.exercise, { paddingBottom: verdict ? 0 : Math.max(12, insets.bottom) }]}>
        <Question
          exercise={exercise}
          onAnswer={session.answer}
          disabled={verdict !== null}
          // Where the exercise area starts; keyboard avoidance inside it needs
          // that distance to work out the real overlap.
          keyboardVerticalOffset={insets.top + headerHeight}
        />
      </View>

      {verdict ? (
        <LessonFeedback exercise={exercise} verdict={verdict} bottomInset={insets.bottom} onContinue={handleContinue} />
      ) : null}

      <CoachMark visible={coach.visible && !verdict} steps={coachSteps} step={coach.step} onNext={coach.next} onSkip={coach.skip} />
    </View>
  );
}

interface QuestionProps {
  exercise: Exercise;
  onAnswer: AnswerHandler;
  disabled: boolean;
  keyboardVerticalOffset: number;
}

function Question({ keyboardVerticalOffset, ...props }: QuestionProps) {
  switch (props.exercise.type) {
    case 'multiple_choice':
      return <MultipleChoiceExercise {...props} />;
    case 'true_false':
      return <TrueFalseExercise {...props} />;
    case 'match_pairs':
      return <MatchPairsExercise {...props} />;
    case 'word_order':
      return <WordOrderExercise {...props} />;
    case 'translation':
      return <TranslationExercise {...props} keyboardVerticalOffset={keyboardVerticalOffset} />;
    case 'fill_blank':
      return <FillBlankExercise {...props} keyboardVerticalOffset={keyboardVerticalOffset} />;
    case 'writing':
      return <WritingExercise {...props} keyboardVerticalOffset={keyboardVerticalOffset} />;
  }
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.cream[50] },
  // As dark as the overlay above it, so the lesson does not shine through between two celebrations.
  celebrating: { backgroundColor: '#020617' },
  progress: { flex: 1 },
  counter: { fontSize: FONT_SIZE.sm, fontWeight: '600', color: c.gray[500], minWidth: 40, textAlign: 'right' },
  combo: {
    flexDirection: 'row', alignItems: 'center', gap: 2, backgroundColor: c.fireSoft, paddingHorizontal: SPACING.sm,
    paddingVertical: 4, borderRadius: RADIUS.full, borderWidth: 1, borderColor: c.fireSoftBorder,
  },
  comboText: { fontSize: 13, fontWeight: '800', color: c.fireText },
  exercise: { flex: 1, paddingHorizontal: SPACING.lg, paddingTop: SPACING.md },
});
