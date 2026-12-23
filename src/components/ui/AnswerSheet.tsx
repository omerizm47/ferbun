import React, { useEffect, useMemo } from 'react';
import { View, Text, ScrollView, StyleSheet, ViewStyle, StyleProp, useWindowDimensions } from 'react-native';
import Animated, { FadeInUp, useSharedValue, useAnimatedStyle, withDelay, withTiming, Easing } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { SPACING, RADIUS, FONT_SIZE, SHADOWS, TYPOGRAPHY, ThemeColors } from '../../theme';
import { useColors } from '../../theme/ThemeProvider';
import { useT } from '../../i18n/LanguageProvider';
import { useChrome } from '../../hooks/useChrome';
import { useAnnounce } from '../../hooks/useAnnounce';
import { bilingualKicker } from '../../data/chrome';
import UpperText from './UpperText';

interface Props {
  correct: boolean;
  /** The learner tapped "I don't know": the answer is given without a verdict on them. */
  gaveUp?: boolean;
  /** In place of the usual gloss of the verdict, where that would not say what happened. */
  headline?: string;
  bottomInset: number;
  style?: StyleProp<ViewStyle>;
  /** The right answer, shown and spoken when `correct` is false. */
  correctAnswer?: string;
  /** Heads the answer box in place of "Correct answer"; stored already-uppercased. */
  answerLabel?: string;
  /** Under the answer, inside its box: what to notice about it. */
  answerNote?: string;
  /** Why the answer is what it is. Shown and spoken after any answer that has one. */
  explanation?: string;
  /** Spoken with the verdict, for something only `children` show, such as a spelling note. */
  spokenNote?: string;
  /** The button that moves on. Stays in reach below the part that scrolls. */
  action?: React.ReactNode;
  /** Shown between the verdict and the answer. */
  children?: React.ReactNode;
}

/**
 * Shared premium answer-feedback sheet. Slides up after an answer with a drag
 * handle, a result emblem, and a bilingual headline: the taught verdict over its
 * localized gloss. Used by both the lesson feedback bar and the story
 * comprehension quiz so the "after you answer" moment is identical and on-brand.
 *
 * It appears away from the control that was tapped, so it also speaks itself to
 * a screen reader. It covers at most two thirds of the screen: with large text
 * the content scrolls and `action` stays where it is.
 */
export default function AnswerSheet({ correct, gaveUp = false, headline, bottomInset, style, correctAnswer, answerLabel, answerNote, explanation, spokenNote, action, children }: Props) {
  const c = useColors();
  const t = useT();
  const chrome = useChrome();
  const { height } = useWindowDimensions();
  const styles = useMemo(() => makeStyles(c), [c]);
  const scale = useSharedValue(0);
  useEffect(() => {
    // Ease the emblem in just after the sheet rises — calm, no bounce.
    scale.value = withDelay(80, withTiming(1, { duration: 240, easing: Easing.out(Easing.cubic) }));
  }, [scale]);
  const emblemAnim = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const outcome = correct ? 'correct' : gaveUp ? 'gaveUp' : 'wrong';
  const look = {
    correct: { accent: c.success, text: c.successText, sheet: styles.correct, icon: 'checkmark' as const, gloss: t.feedback.correct, verdict: chrome.feedbackCorrect },
    wrong: { accent: c.error, text: c.error, sheet: styles.wrong, icon: 'close' as const, gloss: t.feedback.wrong, verdict: chrome.feedbackWrong },
    gaveUp: { accent: c.fireSolid, text: c.fireText, sheet: styles.gaveUp, icon: 'bulb' as const, gloss: t.feedback.gaveUp, verdict: '' },
  }[outcome];
  const gloss = headline ?? look.gloss;
  const answer = correct ? undefined : correctAnswer;
  const spokenAnswer = answer && (answerLabel ? `${answerLabel}: ${answer.replace(/\n/g, ', ')}` : t.feedback.answerA11y(answer));

  useAnnounce([gloss, spokenAnswer, answer && answerNote, spokenNote, explanation].filter(Boolean).join('. '));

  return (
    <Animated.View
      entering={FadeInUp.duration(300)}
      style={[styles.sheet, look.sheet, { maxHeight: height * 0.66, paddingBottom: bottomInset + SPACING.lg }, style]}
    >
      <View style={styles.handle} />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} alwaysBounceVertical={false}>
        <View style={styles.head} accessible accessibilityRole="header" accessibilityLabel={[look.verdict, gloss].filter(Boolean).join(', ')}>
          <Animated.View style={[styles.emblem, { backgroundColor: look.accent }, SHADOWS.md, emblemAnim]}>
            <Ionicons name={look.icon} size={26} color={c.onAccent} />
          </Animated.View>
          <View style={styles.headText}>
            {look.verdict ? <Text style={[styles.ku, { color: look.text }]} maxFontSizeMultiplier={2}>{look.verdict}</Text> : null}
            <UpperText style={styles.en}>{gloss}</UpperText>
          </View>
        </View>
        {children}
        {answer ? (
          <View style={styles.answerBox}>
            <Text style={styles.answerLabel}>{answerLabel ?? bilingualKicker(chrome.correctAnswerLabel, t.exercises.correctAnswer)}</Text>
            <Text style={styles.answerText}>{answer}</Text>
            {answerNote ? <Text style={styles.answerNote}>{answerNote}</Text> : null}
          </View>
        ) : null}
        {explanation ? <Text style={styles.explanation}>{explanation}</Text> : null}
      </ScrollView>
      {action ? <View style={styles.action}>{action}</View> : null}
    </Animated.View>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  sheet: {
    padding: SPACING.lg, paddingTop: SPACING.md, borderTopLeftRadius: 28, borderTopRightRadius: 28,
    shadowColor: c.black, shadowOffset: { width: 0, height: -6 }, shadowOpacity: 0.14, shadowRadius: 20, elevation: 12,
  },
  correct: { backgroundColor: c.successBg, borderTopWidth: 3, borderTopColor: c.success },
  wrong: { backgroundColor: c.errorBg, borderTopWidth: 3, borderTopColor: c.error },
  gaveUp: { backgroundColor: c.fireSoft, borderTopWidth: 3, borderTopColor: c.fireSolid },
  handle: { width: 40, height: 4, borderRadius: 2, backgroundColor: c.hairline, alignSelf: 'center', marginBottom: SPACING.md },
  // Edge to edge, so the shadows of the cards inside are not cut off at the padding.
  scroll: { flexGrow: 0, marginHorizontal: -SPACING.lg },
  scrollContent: { paddingHorizontal: SPACING.lg },
  head: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, marginBottom: SPACING.md },
  emblem: { width: 48, height: 48, borderRadius: 24, justifyContent: 'center', alignItems: 'center' },
  headText: { flex: 1 },
  ku: { fontSize: FONT_SIZE.xl, fontWeight: '800', letterSpacing: -0.3 },
  en: { ...TYPOGRAPHY.kicker, color: c.gray[500], marginTop: 1 },
  answerBox: { backgroundColor: c.white, padding: SPACING.md, borderRadius: RADIUS.md, marginBottom: SPACING.sm, borderLeftWidth: 3, borderLeftColor: c.gray[300] },
  answerLabel: { fontSize: 11, fontWeight: '700', color: c.gray[500], letterSpacing: 1, marginBottom: 4 },
  answerText: { fontSize: FONT_SIZE.lg, fontWeight: '800', color: c.midnight[800] },
  answerNote: { fontSize: FONT_SIZE.sm, color: c.gray[600], lineHeight: 20, marginTop: 4 },
  explanation: { fontSize: FONT_SIZE.sm, color: c.gray[600], marginBottom: SPACING.sm, lineHeight: 20, backgroundColor: c.tintSoft, padding: SPACING.md, borderRadius: RADIUS.md },
  action: { marginTop: SPACING.sm },
});
