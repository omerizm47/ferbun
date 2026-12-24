import React, { useCallback, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { RouteProp, useNavigation, usePreventRemove, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTheme } from '../theme/themeContext';
import { useLang } from '../i18n/LanguageProvider';
import { resolveStoryQuestion } from '../i18n/content';
import { StoryWord } from '../data/stories';
import { useChrome } from '../hooks/useChrome';
import { useTrackContent } from '../hooks/useTrackContent';
import { storyCover } from '../kilim/covers';
import { RootStackParamList } from '../navigation/AppNavigator';
import { useProgressStore } from '../stores/progressStore';
import { haptics } from '../utils/haptics';
import { storyPassMark, storyPassed } from '../utils/lessonScoring';
import { shuffle } from '../utils/shuffle';
import { page } from '../components/exercises/page';
import AnswerRow from '../components/lesson/AnswerRow';
import Prompt from '../components/lesson/Prompt';
import Verdict from '../components/lesson/Verdict';
import QuizResult from '../components/stories/QuizResult';
import Reader from '../components/stories/Reader';
import EmptyState from '../components/ui/EmptyState';
import { Pips } from '../components/ui/Lozenges';
import { Reward, rewardsOf } from '../components/ui/Rewards';
import SystemBar from '../components/ui/SystemBar';
import TopBar from '../components/ui/TopBar';

/** Case/whitespace-insensitive answer match, a guard against data-entry typos. */
const sameAnswer = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

interface Result { passed: boolean; xp: number; rewards: Reward[] }

export default function StoryScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList, 'Story'>>();
  const { storyId } = useRoute<RouteProp<RootStackParamList, 'Story'>>().params;
  const { colors: c } = useTheme();
  const { t, lang } = useLang();
  const chrome = useChrome();
  const { stories, getStoryById } = useTrackContent();
  const { markStoryComplete, recordPractice, completedStories } = useProgressStore();
  const story = getStoryById(storyId);

  const [word, setWord] = useState<StoryWord | null>(null);
  const [glossed, setGlossed] = useState(false);
  const [quizOpen, setQuizOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [right, setRight] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  // Bumped on every new quiz attempt so the answer order is reshuffled.
  const [attempt, setAttempt] = useState(0);
  // Double-tap guards: one verdict per question, one advance per verdict, one result per attempt.
  const answerLock = useRef(false);
  const done = useRef(false);

  // Options in a random order per question (stable while the question is shown),
  // so the right answer is never simply "always the first".
  const question = story?.comprehensionQuestions[index];
  const resolved = useMemo(() => (question ? resolveStoryQuestion(question, lang) : null), [question, lang]);
  const options = useMemo(
    () => (resolved ? shuffle(resolved.options) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [resolved, attempt],
  );

  const resetQuiz = useCallback(() => {
    answerLock.current = false;
    done.current = false;
    setResult(null);
    setIndex(0);
    setPicked(null);
    setRight(0);
    setAttempt((a) => a + 1);
  }, []);
  const closeQuiz = useCallback(() => { setQuizOpen(false); resetQuiz(); }, [resetQuiz]);

  // Going back in the middle of the quiz returns to the page, not to the shelf.
  usePreventRemove(quizOpen && !result, closeQuiz);

  const leave = () => navigation.goBack();
  const bar = <SystemBar />;

  if (!story) {
    return (
      <View style={[s.page, { backgroundColor: c.wall }]}>
        {bar}
        <TopBar onExit={leave} exit="back" />
        <EmptyState motif="book" titleKu={chrome.storyNotFoundTitle} title={t.reader.notFoundTitle} message={t.reader.notFoundMessage} actionLabel={t.common.goBack} onAction={leave} />
      </View>
    );
  }

  const total = story.comprehensionQuestions.length;

  if (!quizOpen || !resolved) {
    return <>{bar}<Reader story={story} word={word} onWord={setWord} glossed={glossed} onToggleGlosses={() => setGlossed((g) => !g)} onExit={leave} onQuiz={() => { resetQuiz(); setQuizOpen(true); }} /></>;
  }

  if (result) {
    const next = stories.find((x) => x.id !== story.id && !completedStories[x.id]);
    return (
      <>
        {bar}
        <QuizResult
          passed={result.passed}
          right={right}
          total={total}
          need={storyPassMark(total)}
          xp={result.xp}
          rewards={result.rewards}
          cover={storyCover(story, stories.indexOf(story))}
          next={next ? { title: next.title, open: () => navigation.replace('Story', { storyId: next.id }) } : null}
          onRetry={resetQuiz}
          onBack={closeQuiz}
          onExit={leave}
        />
      </>
    );
  }

  const choose = (option: string) => {
    if (picked || answerLock.current) return;
    answerLock.current = true;
    setPicked(option);
    if (sameAnswer(option, resolved.correct)) {
      setRight((n) => n + 1);
      haptics.success();
    } else {
      haptics.error();
    }
  };

  const advance = () => {
    if (!answerLock.current) return;
    answerLock.current = false;
    if (index + 1 < total) {
      setPicked(null);
      setIndex((i) => i + 1);
      return;
    }
    if (done.current) return;
    done.current = true;
    if (storyPassed(right, total)) {
      const outcome = markStoryComplete(story.id);
      setResult({ passed: true, xp: outcome.xpAwarded, rewards: rewardsOf(outcome) });
    } else {
      // Reading and attempting still counts as today's practice, but the story
      // is only finished (XP, badge, its cover woven) once the quiz is passed.
      setResult({ passed: false, xp: 0, rewards: rewardsOf(recordPractice()) });
    }
  };

  const correct = picked !== null && sameAnswer(picked, resolved.correct);

  return (
    <View style={[s.page, { backgroundColor: c.wall }]}>
      {bar}
      <TopBar onExit={closeQuiz} exitLabel={t.reader.back}>
        <Pips filled={right} total={total} label={t.lesson.progressA11y(right, total)} />
      </TopBar>
      <ScrollView style={s.page} contentContainerStyle={page.scroll} showsVerticalScrollIndicator={false}>
        <Prompt taskKu={chrome.comprehensionKicker} task={`${index + 1}/${total}`} text={resolved.question} />
        {options.map((option) => (
          <AnswerRow
            key={option}
            label={option}
            state={picked === null ? 'open' : sameAnswer(option, resolved.correct) ? 'right' : option === picked ? 'wrong' : 'rest'}
            onPress={() => choose(option)}
          />
        ))}
      </ScrollView>
      {picked !== null && (
        <Verdict
          correct={correct}
          answer={correct ? undefined : { label: t.exercises.correctAnswer, text: resolved.correct }}
          onNext={advance}
          nextLabel={index + 1 === total ? t.reader.seeResult : undefined}
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({ page: { flex: 1 } });
