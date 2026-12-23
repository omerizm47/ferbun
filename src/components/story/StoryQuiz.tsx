import React, { useMemo, useRef, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, usePreventRemove } from '@react-navigation/native';
import { SPACING, FONT_SIZE, SHADOWS, TYPOGRAPHY, ThemeColors } from '../../theme';
import { useColors } from '../../theme/ThemeProvider';
import { useLang } from '../../i18n/LanguageProvider';
import { formatPercent, resolveStoryQuestion } from '../../i18n/content';
import { Story } from '../../data/stories';
import { bilingualKicker } from '../../data/chrome';
import { useChrome } from '../../hooks/useChrome';
import { useAnnounce } from '../../hooks/useAnnounce';
import { useProgressStore } from '../../stores/progressStore';
import { confirmDestructive } from '../../utils/confirm';
import { haptics } from '../../utils/haptics';
import { shuffle } from '../../utils/shuffle';
import { storyPassMark, storyPassed } from '../../utils/lessonScoring';
import AnimatedProgressBar from '../ui/AnimatedProgressBar';
import AnswerSheet from '../ui/AnswerSheet';
import Button from '../ui/Button';
import CelebrationOverlay, { Celebration, celebrationsFor } from '../ui/CelebrationOverlay';
import { KurdishSun, KilimBorder, KilimDiamond } from '../ui/KurdishDecorations';
import OptionRow, { OptionState } from '../exercises/OptionRow';
import QuestionScroll from '../exercises/QuestionScroll';

/** Case/whitespace-insensitive answer match: guards against data-entry typos. */
const sameAnswer = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

interface Props {
  story: Story;
  topInset: number;
  bottomInset: number;
  /** Back to the text. */
  onClose: () => void;
}

/**
 * The comprehension quiz of a story and its result. Mounted for one visit, so
 * opening it again always starts over. While it is up, the phone's back button
 * and the swipe from the edge lead to the text and not out of the story.
 */
export default function StoryQuiz({ story, topInset, bottomInset, onClose }: Props) {
  const navigation = useNavigation();
  const c = useColors();
  const { t, lang } = useLang();
  const chrome = useChrome();
  const s = useMemo(() => makeStyles(c), [c]);
  const recordStoryQuiz = useProgressStore((st) => st.recordStoryQuiz);

  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [result, setResult] = useState<{ passed: boolean; xpAwarded: number; bestBefore: number | null } | null>(null);
  const [celebrations, setCelebrations] = useState<Celebration[]>([]);
  // Bumped on every new quiz attempt so the answer order is reshuffled.
  const [attempt, setAttempt] = useState(0);
  // Double-tap guards: one verdict per question, one advance per verdict, one result per attempt.
  const answerLockRef = useRef(false);
  const doneRef = useRef(false);

  const total = story.comprehensionQuestions.length;
  const question = useMemo(() => resolveStoryQuestion(story.comprehensionQuestions[index], lang), [story, index, lang]);
  // Options in a random order per question (stable while the question is shown),
  // so the right answer is never simply "always A".
  const options = useMemo(
    () => shuffle(question.options),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [question, attempt],
  );

  // Ask only when there is an answer to lose.
  const leave = () => {
    if (result || (index === 0 && answer === null)) {
      onClose();
      return;
    }
    haptics.selection();
    confirmDestructive({
      title: t.story.quitQuizTitle,
      message: t.story.quitQuizMessage,
      cancelText: t.lesson.keepGoing,
      confirmText: t.story.quitQuiz,
      onConfirm: onClose,
    });
  };
  usePreventRemove(true, ({ data }) => {
    // The story goes with the variety it belongs to (see StoryScreen), and there is no text left to go back to.
    if (data.action.type === 'RESET') navigation.dispatch(data.action);
    else leave();
  });

  const percent = total > 0 ? Math.round((correctCount / total) * 100) : 0;
  const headline = result?.passed ? t.story.comprehensionComplete : t.story.failGloss;
  const score = t.story.scoreResult(correctCount, total, percent);
  const bestBefore = result?.bestBefore ?? null;
  // Beside an equal result the line would say the same number twice.
  const best = bestBefore === null || bestBefore === percent ? null
    : bestBefore > percent ? t.story.best(formatPercent(bestBefore, lang)) : t.story.newBest(formatPercent(bestBefore, lang));
  useAnnounce(result ? [headline, score, best].filter(Boolean).join('. ') : question.question);

  const handleAnswer = (option: string) => {
    if (answerLockRef.current) return;
    answerLockRef.current = true;
    setAnswer(option);
    if (sameAnswer(option, question.correct)) {
      setCorrectCount((n) => n + 1);
      haptics.success();
    } else {
      haptics.error();
    }
  };

  const handleNext = () => {
    if (!answerLockRef.current) return;
    answerLockRef.current = false;
    if (index + 1 < total) {
      setAnswer(null);
      setIndex(index + 1);
      return;
    }
    if (doneRef.current) return;
    doneRef.current = true;
    // Reading and attempting still counts as today's practice, but the story
    // is only marked read (XP, badge, ✓) once the quiz is passed.
    const passed = storyPassed(correctCount, total);
    const res = recordStoryQuiz(story.id, { percent, passed });
    setResult({ passed, xpAwarded: res.xpAwarded, bestBefore: res.bestBefore });
    setCelebrations(celebrationsFor(res));
  };

  const retry = () => {
    answerLockRef.current = false;
    doneRef.current = false;
    setResult(null);
    setIndex(0);
    setAnswer(null);
    setCorrectCount(0);
    setCelebrations([]);
    setAttempt((n) => n + 1);
  };

  const closeButton = (
    <Pressable onPress={leave} style={s.close} accessibilityRole="button" accessibilityLabel={t.story.closeQuizA11y}>
      <Ionicons name="close" size={24} color={c.gray[600]} />
    </Pressable>
  );

  if (result) {
    const { passed, xpAwarded } = result;
    return (
      <View style={s.container}>
        <View style={[s.header, { paddingTop: topInset + SPACING.sm }]}>{closeButton}</View>
        <ScrollView contentContainerStyle={[s.result, { paddingBottom: bottomInset + SPACING.lg }]} alwaysBounceVertical={false}>
          <View style={s.medalWrap} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
            <View style={s.medalRays} pointerEvents="none">
              <KurdishSun size={150} color={c.fire[200]} />
            </View>
            <View style={[s.medal, SHADOWS.lg]}>
              <Ionicons name="book" size={48} color={c.onAccent} />
            </View>
          </View>
          {passed && chrome.storyDoneTitle ? (
            <Text style={s.resultTitle} maxFontSizeMultiplier={1.5}>{chrome.storyDoneTitle}</Text>
          ) : null}
          <Text style={s.resultGloss} accessibilityRole="header">{headline}</Text>
          <View style={s.resultKilim} pointerEvents="none">
            <KilimBorder width={120} color={c.fire[300]} />
          </View>
          <Text style={s.resultScore}>{score}</Text>
          {best ? <Text style={s.resultBest}>{best}</Text> : null}
          {xpAwarded > 0 ? (
            <View style={s.xpRow}>
              <Ionicons name="star" size={18} color={c.warning} />
              <Text style={s.xpText}>+{xpAwarded} {t.lesson.xpLabel}</Text>
            </View>
          ) : null}
          {passed ? null : <Text style={s.resultNote}>{t.story.passNeeded(storyPassMark(total), total)}</Text>}
          <View style={s.resultActions}>
            {passed ? null : <Button label={t.story.retryQuiz} icon="refresh" onPress={retry} />}
            <Button label={t.story.backToStory} icon="arrow-back" onPress={leave} variant={passed ? 'primary' : 'secondary'} />
          </View>
        </ScrollView>
        <CelebrationOverlay
          celebration={celebrations[0] ?? null}
          onDismiss={() => setCelebrations((q) => q.slice(1))}
        />
      </View>
    );
  }

  const answered = answer !== null;
  const correct = answered && sameAnswer(answer, question.correct);
  const position = `${index + 1} / ${total}`;

  return (
    <View style={s.container}>
      <View style={[s.header, { paddingTop: topInset + SPACING.sm }]}>
        {closeButton}
        <AnimatedProgressBar style={s.progress} progress={(index + (answered ? 1 : 0)) / total} minFill={0.04} valueText={position} />
        {/* The bar speaks the same count. */}
        <Text style={s.position} maxFontSizeMultiplier={1.5} accessibilityElementsHidden importantForAccessibility="no">{position}</Text>
      </View>

      <View style={[s.body, { paddingBottom: answered ? 0 : bottomInset }]}>
        {/* A new question starts at its top, however far the last one was scrolled. */}
        <QuestionScroll key={`${attempt}:${index}`}>
          <View style={s.kickerRow}>
            <KilimDiamond size={13} color={c.fire[400]} />
            <Text style={s.kicker} maxFontSizeMultiplier={2}>{bilingualKicker(chrome.comprehensionKicker, t.story.comprehensionKicker)}</Text>
          </View>
          <Text style={s.question} accessibilityRole="header">{question.question}</Text>
          <View style={s.options}>
            {options.map((option, i) => {
              const state: OptionState = !answered
                ? 'idle'
                : sameAnswer(option, question.correct) ? 'correct' : option === answer ? 'wrong' : 'idle';
              return (
                <OptionRow key={option} index={i} label={option} state={state} onPress={() => handleAnswer(option)} disabled={answered} />
              );
            })}
          </View>
        </QuestionScroll>
      </View>

      {answered ? (
        <AnswerSheet
          correct={correct}
          bottomInset={bottomInset}
          correctAnswer={question.correct}
          action={(
            <Button
              label={index === total - 1 ? t.story.seeResults : t.story.next}
              icon="arrow-forward"
              iconPosition="right"
              color={correct ? c.success : c.error}
              onPress={handleNext}
            />
          )}
        />
      ) : null}
    </View>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.cream[50] },
  header: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, paddingHorizontal: SPACING.md, paddingBottom: SPACING.sm },
  close: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
  progress: { flex: 1 },
  position: { fontSize: FONT_SIZE.sm, fontWeight: '600', color: c.gray[500], minWidth: 40, textAlign: 'right' },

  body: { flex: 1, paddingHorizontal: SPACING.lg, paddingTop: SPACING.md },
  kickerRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: SPACING.md },
  // Both halves are stored in capitals: the phone would turn a Turkish i into I.
  kicker: { ...TYPOGRAPHY.kicker, textTransform: 'none', color: c.fireText, flexShrink: 1 },
  question: { fontSize: FONT_SIZE.xl, fontWeight: '700', color: c.midnight[800], marginBottom: SPACING.lg, lineHeight: 28 },
  options: { gap: SPACING.sm },

  result: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: SPACING.xl },
  medalWrap: { width: 150, height: 150, justifyContent: 'center', alignItems: 'center', marginBottom: SPACING.lg },
  medalRays: { position: 'absolute', opacity: 0.55 },
  medal: { width: 96, height: 96, borderRadius: 48, backgroundColor: c.fireSolid, justifyContent: 'center', alignItems: 'center' },
  resultTitle: { fontSize: FONT_SIZE.xxxl, fontWeight: '800', color: c.fire[600], letterSpacing: -0.5, textAlign: 'center' },
  resultGloss: { fontSize: FONT_SIZE.xs, fontWeight: '700', color: c.gray[500], letterSpacing: 2, marginTop: 2, textAlign: 'center' },
  resultKilim: { marginVertical: SPACING.md, opacity: 0.9 },
  resultScore: { fontSize: FONT_SIZE.lg, fontWeight: '700', color: c.midnight[800], textAlign: 'center' },
  resultBest: { fontSize: FONT_SIZE.sm, fontWeight: '600', color: c.gray[600], textAlign: 'center', marginTop: 4 },
  resultNote: { fontSize: FONT_SIZE.md, color: c.gray[600], textAlign: 'center', lineHeight: 22, marginTop: SPACING.sm },
  xpRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: SPACING.md },
  xpText: { fontSize: FONT_SIZE.md, fontWeight: '700', color: c.warningText },
  resultActions: { alignSelf: 'stretch', gap: SPACING.sm, marginTop: SPACING.xl },
});
