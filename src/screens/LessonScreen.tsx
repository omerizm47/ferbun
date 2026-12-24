import React, { useCallback, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GUTTER } from '../theme';
import { useColors } from '../theme/themeContext';
import { useLang } from '../i18n/LanguageProvider';
import { exerciseExplanation, lessonTitle, resolveChoices, resolveTypedAnswer } from '../i18n/content';
import type { Lang, UiStrings } from '../i18n/types';
import { LessonResult, useProgressStore } from '../stores/progressStore';
import { Exercise, Lesson } from '../data/types';
import { TaughtChrome } from '../data/chrome';
import { useChrome } from '../hooks/useChrome';
import { useTrackContent } from '../hooks/useTrackContent';
import { nextOn, readLoom } from '../kilim/loom';
import { RootStackParamList } from '../navigation/AppNavigator';
import { displayAnswer } from '../utils/answers';
import { haptics } from '../utils/haptics';
import { lessonScore, lessonXp } from '../utils/lessonScoring';
import { playSound } from '../utils/sounds';
import Question from '../components/exercises/Question';
import LessonFinish from '../components/lesson/LessonFinish';
import TeachCards from '../components/lesson/TeachCards';
import Verdict from '../components/lesson/Verdict';
import { Run, restoreRun, toDraft } from '../components/lesson/draft';
import { Missed, missedMeanings, missedWords, pairMeaning } from '../components/lesson/missed';
import { Ending, endingOf, isReviewLesson, lessonCards, whatNext } from '../components/lesson/path';
import { COMBO_SHOWN, Verdict as Judged, useLessonSession } from '../components/lesson/useLessonSession';
import AskSheet from '../components/ui/AskSheet';
import Btn from '../components/ui/Btn';
import EmptyState from '../components/ui/EmptyState';
import Ku, { sentence } from '../components/ui/Ku';
import { Pips } from '../components/ui/Lozenges';
import SystemBar from '../components/ui/SystemBar';
import TopBar from '../components/ui/TopBar';
import Txt from '../components/ui/Txt';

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

type Nav = NativeStackNavigationProp<RootStackParamList, 'Lesson'>;

export default function LessonScreen() {
  const navigation = useNavigation<Nav>();
  const { lessonId, resume } = useRoute<RouteProp<RootStackParamList, 'Lesson'>>().params;
  const c = useColors();
  const { t, lang } = useLang();
  const chrome = useChrome();
  const { getLessonById, getOrderedExercisesForLesson } = useTrackContent();
  const lesson = getLessonById(lessonId);
  const exercises = useMemo(() => getOrderedExercisesForLesson(lessonId), [getOrderedExercisesForLesson, lessonId]);
  if (lesson && exercises.length > 0) return <Entry key={lessonId} lesson={lesson} exercises={exercises} resume={resume} />;

  const leave = () => navigation.goBack();
  return (
    <View style={[s.fill, { backgroundColor: c.wall }]}>
      <SystemBar />
      <TopBar onExit={leave} />
      {lesson
        ? <EmptyState titleKu={chrome.lessonComingSoonTitle} title={t.lesson.comingSoonTitle} message={t.lesson.comingSoonMessage(lessonTitle(lesson, lang))} actionLabel={t.common.goBack} onAction={leave} />
        : <EmptyState titleKu={chrome.lessonNotFoundTitle} title={t.lesson.notFoundTitle} message={t.lesson.notFoundMessage} actionLabel={t.common.goBack} onAction={leave} />}
    </View>
  );
}

/** Opens a lesson: at once, or with a question when it was left halfway and the button that led here did not say so. */
function Entry({ lesson, exercises, resume }: { lesson: Lesson; exercises: Exercise[]; resume?: boolean }) {
  const navigation = useNavigation<Nav>();
  const c = useColors();
  const { t, lang } = useLang();
  // Read once: every answer from here on changes it.
  const [halfway] = useState(() => restoreRun(useProgressStore.getState().lessonDrafts[lesson.id], exercises));
  const [start, setStart] = useState<'halfway' | 'top' | null>(!halfway ? 'top' : resume ? 'halfway' : null);
  if (start || !halfway) return <Practice lesson={lesson} exercises={exercises} from={start === 'halfway' ? halfway : undefined} />;

  const leave = () => navigation.goBack();
  const startOver = () => {
    useProgressStore.getState().saveLessonDraft(lesson.id, null);
    setStart('top');
  };
  return (
    <View style={[s.fill, { backgroundColor: c.wall }]}>
      <SystemBar />
      <TopBar onExit={leave} />
      <View style={s.title}>
        <Ku accessibilityRole="header">{sentence(lesson.titleKu)}</Ku>
        <Txt v="strong">{lessonTitle(lesson, lang)}</Txt>
      </View>
      <AskSheet title={t.lesson.resumeTitle} message={t.lesson.resumeSub(halfway.index + 1, halfway.queue.length)} onClose={leave}>
        <Btn label={t.common.continue} onPress={() => setStart('halfway')} />
        <Btn label={t.lesson.startOver} kind="outline" onPress={startOver} />
      </AskSheet>
    </View>
  );
}

/** The right answer as the learner should remember it. */
function answerText(exercise: Exercise, { meta }: Judged, lang: Lang, t: UiStrings): string {
  if (meta.missedPairs) return meta.missedPairs.map((pair) => pairMeaning(pair, lang)).map(({ ku, gloss }) => `${ku} = ${gloss}`).join('\n');
  // The accepted spelling that is closest to what was typed.
  if (meta.note === 'digraph' && meta.spelling) return meta.spelling;
  if (exercise.type === 'true_false') return exercise.correctAnswer === 'True' ? t.exercises.true : t.exercises.false;
  return displayAnswer(exercise.type === 'multiple_choice' ? resolveChoices(exercise, lang).correct : resolveTypedAnswer(exercise, lang));
}

interface Finish { score: number; fresh: boolean; result: LessonResult; ending: Ending | null; next: Lesson | null }

/** One run through a lesson: its words, its questions, its result. `from` goes on with one that was left. */
function Practice({ lesson, exercises, from }: { lesson: Lesson; exercises: Exercise[]; from?: Run }) {
  const navigation = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const c = useColors();
  const { t, lang } = useLang();
  const chrome = useChrome();
  const content = useTrackContent();
  const lessonProgress = useProgressStore((st) => st.lessonProgress);

  // What the learner had done when they came in. Read once: this run changes it.
  const [before] = useState(() => useProgressStore.getState().lessonProgress[lesson.id]);
  const [cards] = useState(() => {
    const { isLessonPassed, vocabMastery } = useProgressStore.getState();
    return lessonCards(lesson.id, content.getLessonTeachCards(lesson.id, lang), content, { completed: !!before?.completed, isPassed: isLessonPassed, deck: vocabMastery });
  });
  const [phase, setPhase] = useState<'teach' | 'practice'>(!from && cards.length > 0 ? 'teach' : 'practice');
  const [headerHeight, setHeaderHeight] = useState(0);
  const [finish, setFinish] = useState<Finish | null>(null);
  // Two quick taps on the last Continue must not complete the lesson twice.
  const finished = useRef(false);

  // Each miss goes to the review deck when it happens, and each answer into the
  // draft. Leaving halfway, or the phone closing the app, then loses neither,
  // which is why nobody is asked whether they really want to leave.
  const noteMiss = useCallback((miss: Missed) => {
    useProgressStore.getState().noteMissedWords(missedWords(miss, lang, content.vocabulary));
  }, [lang, content]);
  const saveRun = useCallback((run: Run) => {
    useProgressStore.getState().saveLessonDraft(lesson.id, toDraft(run));
  }, [lesson.id]);
  const session = useLessonSession(exercises, noteMiss, saveRun, from);
  const { exercise, verdict, missed, maxCombo } = session;
  const praise = useMemo(() => {
    const words = PRAISE.filter((p) => chrome[p.slot]);
    return verdict && verdict.combo >= COMBO_SHOWN && words.length > 0 ? words[Math.floor(Math.random() * words.length)] : undefined;
  }, [verdict, chrome]);

  const leave = () => navigation.goBack();
  const open = (next: Lesson) => navigation.replace('Lesson', { lessonId: next.id, unitId: next.unitId });
  const loom = useMemo(() => readLoom(content.courses, lessonProgress), [content.courses, lessonProgress]);

  const complete = () => {
    if (finished.current) return;
    finished.current = true;
    const store = useProgressStore.getState();
    const score = lessonScore(exercises.length, missed.length);
    const result = store.completeLesson(lesson.id, score, lessonXp(score, maxCombo), maxCombo, {
      taught: cards.map((card) => ({ ku: card.ku, gloss: card.en })),
      missed: [], // noted when they happened
    });
    playSound('success');
    haptics.success();
    const onward = whatNext(lesson.id, store.isLessonPassed, content.courses);
    // The lesson after this one, unless that was done before too: then on to where the learner really is.
    const following = onward.kind === 'lesson' && !store.isLessonCompleted(onward.lesson.id) ? onward.lesson : undefined;
    setFinish({
      score,
      fresh: !before?.completed || (score >= 100 && before.score < 100),
      result,
      ending: endingOf(lesson.id, score, before, onward, content.courses),
      next: following ?? nextOn(readLoom(content.courses, useProgressStore.getState().lessonProgress))?.lesson ?? null,
    });
  };

  const goOn = () => {
    const moved = session.advance();
    if (moved) playSound('click');
    else if (moved === false) complete();
  };

  const bar = <SystemBar />;

  if (finish) {
    const unit = loom.find((u) => u.unit.id === lesson.unitId);
    const { next } = finish;
    return unit && (
      <LessonFinish
        unit={unit}
        at={unit.lessons.findIndex((l) => l.lesson.id === lesson.id)}
        fresh={finish.fresh}
        score={finish.score}
        right={exercises.length - missed.length}
        total={exercises.length}
        result={finish.result}
        missed={missedMeanings(missed, lang, content.vocabulary)}
        ending={finish.ending}
        next={next && { title: lessonTitle(next, lang), start: () => open(next) }}
        onRetry={() => open(lesson)}
        onDone={leave}
      />
    );
  }

  if (phase === 'teach') {
    return <>{bar}<TeachCards lesson={lesson} cards={cards} recall={!!before?.completed || isReviewLesson(lesson)} onExit={leave} onStart={() => setPhase('practice')} /></>;
  }
  if (!exercise) return null;

  const tell = (judged: Judged) => {
    const { correct, meta, combo } = judged;
    const answer = answerText(exercise, judged, lang, t);
    if (meta.missedPairs) return { tone: 'plain' as const, headline: t.feedback.allMatched, answer: { label: t.lesson.missedTitle, text: answer } };
    if (meta.gaveUp) return { tone: 'plain' as const, headline: t.feedback.gaveUp, answer: { text: answer } };
    if (!correct) return { tone: 'wrong' as const, answer: { label: t.exercises.correctAnswer, text: answer, hint: meta.note === 'digraph' ? t.lesson.digraphHint : undefined } };
    return {
      tone: 'right' as const,
      praise: praise && { ku: chrome[praise.slot], gloss: lang === 'tr' ? praise.tr : praise.en },
      note: combo >= COMBO_SHOWN ? t.lesson.inARow(combo) : undefined,
      answer: meta.spelling ? { label: t.exercises.correctSpelling, text: meta.spelling, hint: meta.note === 'spacing' ? t.lesson.spacingHint : t.lesson.spellingHint } : undefined,
    };
  };

  return (
    <View style={[s.fill, { backgroundColor: c.wall }]}>
      {bar}
      <View onLayout={(e) => setHeaderHeight(e.nativeEvent.layout.height)}>
        <TopBar onExit={leave}>
          <Pips filled={session.solved} total={exercises.length} label={t.lesson.progressA11y(session.solved, exercises.length)} />
        </TopBar>
      </View>
      {/* A fresh key per question, so no typed text or selection leaks into the next one. */}
      <View style={s.fill} key={`${session.index}-${exercise.id}`}>
        <Question exercise={exercise} onAnswer={session.answer} disabled={verdict !== null} keyboardVerticalOffset={Math.max(headerHeight, insets.top)} />
      </View>
      {verdict && <Verdict {...tell(verdict)} explanation={exerciseExplanation(exercise, lang)} onNext={goOn} />}
    </View>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  title: { paddingHorizontal: GUTTER, paddingTop: 8 },
});
