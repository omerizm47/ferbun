import React, { useCallback, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { NavigationAction, RouteProp, useNavigation, usePreventRemove, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/themeContext';
import { useLang } from '../i18n/LanguageProvider';
import { exerciseExplanation, lessonTitle, resolveChoices, resolveTypedAnswer } from '../i18n/content';
import { useProgressStore } from '../stores/progressStore';
import { Exercise } from '../data/types';
import { TaughtChrome } from '../data/chrome';
import { useChrome } from '../hooks/useChrome';
import { useTrackContent } from '../hooks/useTrackContent';
import { nextOn, readLoom } from '../kilim/loom';
import { RootStackParamList } from '../navigation/AppNavigator';
import { displayAnswer } from '../utils/answers';
import { haptics } from '../utils/haptics';
import { lessonScore, lessonXp } from '../utils/lessonScoring';
import { mistakePair } from '../utils/mistakes';
import { playSound } from '../utils/sounds';
import { AnswerMeta } from '../components/exercises/answerTypes';
import MatchPairsExercise from '../components/exercises/MatchPairsExercise';
import MultipleChoiceExercise from '../components/exercises/MultipleChoiceExercise';
import TrueFalseExercise from '../components/exercises/TrueFalseExercise';
import TypedExercise from '../components/exercises/TypedExercise';
import LessonFinish from '../components/lesson/LessonFinish';
import TeachCards from '../components/lesson/TeachCards';
import Verdict from '../components/lesson/Verdict';
import AskSheet from '../components/ui/AskSheet';
import Btn from '../components/ui/Btn';
import EmptyState from '../components/ui/EmptyState';
import { Pips } from '../components/ui/Lozenges';
import { Reward, rewardsOf } from '../components/ui/Rewards';
import SystemBar from '../components/ui/SystemBar';
import TopBar from '../components/ui/TopBar';

// Praise for a run of right answers. The taught half lives in the chrome table,
// one slot per entry; a track that has not authored a slot never draws it.
type Praise = { slot: keyof TaughtChrome; en: string; tr: string };
const PRAISE: Praise[] = [
  { slot: 'encourage1', en: 'Well done', tr: 'Aferin' },
  { slot: 'encourage2', en: 'Bravo', tr: 'Yaşa' },
  { slot: 'encourage3', en: 'Long may you live', tr: 'Çok yaşa' },
  { slot: 'encourage4', en: 'Congratulations', tr: 'Tebrikler' },
  { slot: 'encourage5', en: 'You are smart', tr: 'Zekisin' },
  { slot: 'encourage6', en: 'Excellent', tr: 'Mükemmel' },
  { slot: 'encourage7', en: 'Very good', tr: 'Çok iyi' },
];
/** Right answers in a row before the praise changes and the run is counted out loud. */
const RUN = 3;

interface Result { score: number; right: number; xp: number; fresh: boolean; rewards: Reward[]; missed: { ku: string; gloss: string }[] }

export default function LessonScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList, 'Lesson'>>();
  const { lessonId } = useRoute<RouteProp<RootStackParamList, 'Lesson'>>().params;
  const insets = useSafeAreaInsets();
  const { colors: c } = useTheme();
  const { t, lang } = useLang();
  const chrome = useChrome();
  const { courses, getLessonById, getOrderedExercisesForLesson, getLessonTeachCards } = useTrackContent();
  const { completeLesson, lessonProgress } = useProgressStore();
  const lesson = getLessonById(lessonId);
  const exercises = useMemo(() => getOrderedExercisesForLesson(lessonId), [getOrderedExercisesForLesson, lessonId]);
  const teachCards = useMemo(() => getLessonTeachCards(lessonId, lang), [getLessonTeachCards, lessonId, lang]);

  const [phase, setPhase] = useState<'teach' | 'practice'>(() => (teachCards.length >= 2 ? 'teach' : 'practice'));
  const [queue, setQueue] = useState(() => exercises);
  const [index, setIndex] = useState(0);
  const [rightCount, setRightCount] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [verdict, setVerdict] = useState<{ correct: boolean; spelling?: string; praise?: Praise } | null>(null);
  const [missedIds, setMissedIds] = useState<string[]>([]);
  const [run, setRun] = useState(0);
  const [bestRun, setBestRun] = useState(0);
  const [headerHeight, setHeaderHeight] = useState(0);
  /** The way out that was asked for, held back until the learner confirms it. */
  const [leaving, setLeaving] = useState<NavigationAction | null>(null);

  // Guards against double taps: one verdict per question, one advance per verdict,
  // one completion per lesson.
  const answerLock = useRef(false);
  const finished = useRef(false);
  const runRef = useRef(0);

  // Confirm before discarding an in-progress practice run (at least one answer
  // given, not yet finished), for the close button, the Android back button and
  // gestures alike. Teach phase / empty state / pre-first-answer exit freely.
  const hasProgress = phase === 'practice' && (index > 0 || verdict !== null) && !result;
  usePreventRemove(hasProgress, ({ data }) => setLeaving(data.action));
  const leave = useCallback(() => navigation.goBack(), [navigation]);

  const handleAnswer = useCallback((correct: boolean, meta?: AnswerMeta) => {
    if (answerLock.current) return;
    answerLock.current = true;
    if (correct) {
      playSound('correct');
      setRightCount((n) => n + 1);
      runRef.current += 1;
      setRun(runRef.current);
      setBestRun((best) => Math.max(best, runRef.current));
      const words = PRAISE.filter((p) => chrome[p.slot]);
      const praise = runRef.current >= RUN && words.length > 0 ? words[Math.floor(Math.random() * words.length)] : undefined;
      setVerdict({ correct, spelling: meta?.spelling, praise });
    } else {
      playSound('wrong');
      // Track which exercises were missed (for the score and the review list),
      // then re-queue the exercise so it must still be answered correctly.
      const id = queue[index]?.id;
      setMissedIds((prev) => (id && !prev.includes(id) ? [...prev, id] : prev));
      setQueue((prev) => [...prev, prev[index]]);
      runRef.current = 0;
      setRun(0);
      setVerdict({ correct });
    }
  }, [index, queue, chrome]);

  const handleNext = useCallback(() => {
    // Only advance once per answered question (a fast double tap would skip one).
    if (!answerLock.current) return;
    answerLock.current = false;
    setVerdict(null);
    if (index + 1 < queue.length) {
      playSound('click');
      setIndex((i) => i + 1);
      return;
    }
    if (finished.current) return;
    finished.current = true;
    playSound('success');
    const score = lessonScore(exercises.length, missedIds.length);
    const missed = missedIds
      .map((id) => exercises.find((e) => e.id === id))
      .filter((e): e is Exercise => !!e)
      .map((e) => mistakePair(e, lang, t));
    const before = lessonProgress[lessonId];
    const outcome = completeLesson(lessonId, score, lessonXp(score, bestRun), bestRun, {
      taught: teachCards.map((card) => card.ku),
      missed: missed.map((m) => m.ku),
    });
    setResult({
      score,
      right: exercises.length - missedIds.length,
      xp: outcome.xpAwarded,
      fresh: !before?.completed || (score >= 100 && before.score < 100),
      rewards: rewardsOf(outcome),
      missed,
    });
    haptics.success();
  }, [index, queue.length, exercises, missedIds, bestRun, lessonId, lessonProgress, completeLesson, teachCards, lang, t]);

  const loom = useMemo(() => readLoom(courses, lessonProgress), [courses, lessonProgress]);
  const bar = <SystemBar />;

  if (!lesson || exercises.length === 0) {
    return (
      <View style={[s.page, { backgroundColor: c.wall }]}>
        {bar}
        <TopBar onExit={leave} />
        {lesson
          ? <EmptyState titleKu={chrome.lessonComingSoonTitle} title={t.lesson.comingSoonTitle} message={t.lesson.comingSoonMessage(lessonTitle(lesson, lang))} actionLabel={t.common.goBack} onAction={leave} />
          : <EmptyState titleKu={chrome.lessonNotFoundTitle} title={t.lesson.notFoundTitle} message={t.lesson.notFoundMessage} actionLabel={t.common.goBack} onAction={leave} />}
      </View>
    );
  }

  if (result) {
    const unit = loom.find((u) => u.lessons.some((l) => l.lesson.id === lessonId));
    const next = nextOn(loom);
    if (unit) {
      return (
        <LessonFinish
          unit={unit}
          at={unit.lessons.findIndex((l) => l.lesson.id === lessonId)}
          fresh={result.fresh}
          score={result.score}
          right={result.right}
          total={exercises.length}
          xp={result.xp}
          rewards={result.rewards}
          missed={result.missed}
          next={next && { title: lessonTitle(next.lesson, lang), start: () => navigation.replace('Lesson', { lessonId: next.lesson.id, unitId: next.unit.unit.id }) }}
          onDone={leave}
        />
      );
    }
  }

  if (phase === 'teach') {
    return <>{bar}<TeachCards lesson={lesson} cards={teachCards} onExit={leave} onStart={() => setPhase('practice')} /></>;
  }

  const exercise = queue[index];
  const disabled = verdict !== null;
  const question = { exercise, onAnswer: handleAnswer, disabled };

  /** The right answer, in the active language and in the shape the question was asked. */
  const rightAnswer = (): string => {
    if (exercise.type === 'true_false') return exercise.correctAnswer === 'True' ? t.exercises.true : t.exercises.false;
    if (exercise.type === 'multiple_choice' || exercise.type === 'match_pairs') {
      const { correct } = resolveChoices(exercise, lang);
      return Array.isArray(correct) ? correct.join(', ') : correct;
    }
    return displayAnswer(resolveTypedAnswer(exercise, lang));
  };
  const explanation = [verdict?.spelling && t.lesson.spellingHint, exerciseExplanation(exercise, lang)].filter(Boolean).join('\n');

  return (
    <View style={[s.page, { backgroundColor: c.wall }]}>
      {bar}
      <View onLayout={(e) => setHeaderHeight(e.nativeEvent.layout.height)}>
        <TopBar onExit={leave}>
          <Pips filled={Math.min(rightCount, exercises.length)} total={exercises.length} label={t.lesson.progressA11y(rightCount, exercises.length)} />
        </TopBar>
      </View>

      {/* A fresh key per question, so no typed text or selection leaks into the next one. */}
      <View style={s.fill} key={`${index}-${exercise.id}`}>
        {exercise.type === 'multiple_choice' ? <MultipleChoiceExercise {...question} />
          : exercise.type === 'true_false' ? <TrueFalseExercise {...question} />
          : exercise.type === 'match_pairs' ? <MatchPairsExercise {...question} />
          : <TypedExercise {...question} keyboardVerticalOffset={Math.max(headerHeight, insets.top)} />}
      </View>

      {verdict && (
        <Verdict
          correct={verdict.correct}
          praise={verdict.praise && { ku: chrome[verdict.praise.slot], gloss: lang === 'tr' ? verdict.praise.tr : verdict.praise.en }}
          note={verdict.correct && run >= RUN ? t.lesson.inARow(run) : undefined}
          answer={!verdict.correct ? { label: t.exercises.correctAnswer, text: rightAnswer() } : verdict.spelling ? { label: t.exercises.correctSpelling, text: verdict.spelling } : undefined}
          explanation={explanation || undefined}
          onNext={handleNext}
        />
      )}

      {leaving && (
        <AskSheet title={t.lesson.quitTitle} message={t.lesson.quitMessage} onClose={() => setLeaving(null)}>
          <Btn label={t.lesson.keepGoing} onPress={() => setLeaving(null)} />
          <Btn label={t.lesson.quit} kind="outline" onPress={() => { setLeaving(null); navigation.dispatch(leaving); }} />
        </AskSheet>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1 },
  fill: { flex: 1 },
});
