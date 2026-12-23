import React, { useMemo } from 'react';
import { Text, StyleSheet } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { SPACING, RADIUS, FONT_SIZE, SHADOWS, TYPOGRAPHY, ThemeColors } from '../../theme';
import { useColors } from '../../theme/ThemeProvider';
import { Exercise } from '../../data/types';
import { useLang } from '../../i18n/LanguageProvider';
import { exercisePrompt } from '../../i18n/content';
import { useChrome } from '../../hooks/useChrome';
import { bilingualKicker } from '../../data/chrome';
import { AnswerHandler } from './answerTypes';
import QuestionScroll from './QuestionScroll';
import TypedAnswer from './TypedAnswer';

/**
 * Writing exercise — the complement of translation.
 * Shows the meaning (TR/EN) in a prominent "prompt card" and asks the
 * learner to type the Kurdish word or phrase from memory.
 * Differs from TranslationExercise in its visual emphasis: the answer
 * card is large and centred, with the meaning as the dominant element.
 */

interface Props {
  exercise: Exercise;
  onAnswer: AnswerHandler;
  /** Distance from the window top to this exercise's container (header + safe area). */
  keyboardVerticalOffset?: number;
  disabled: boolean;
}

export default function WritingExercise({ exercise, onAnswer, disabled, keyboardVerticalOffset }: Props) {
  const c = useColors();
  const { t, lang } = useLang();
  const chrome = useChrome();
  const styles = useMemo(() => makeStyles(c), [c]);

  const meaning = exercisePrompt(exercise, lang); // TR or EN meaning to display

  return (
    <QuestionScroll avoidKeyboard keyboardVerticalOffset={keyboardVerticalOffset}>
      {/* Kicker */}
      <Text style={styles.kicker}>{bilingualKicker(chrome.exWriteKicker, t.exercises.writeKicker).toUpperCase()}</Text>

      {/* Meaning card — big and centred */}
      <Animated.View entering={FadeInDown.duration(280)} style={styles.meaningCard}>
        <Ionicons name="language-outline" size={20} color={c.fire[500]} style={styles.langIcon} />
        <Text style={styles.meaningText} maxFontSizeMultiplier={2} accessibilityRole="header">{meaning}</Text>
      </Animated.View>

      <TypedAnswer
        exercise={exercise}
        onAnswer={onAnswer}
        disabled={disabled}
        placeholder={t.exercises.writePlaceholder}
        inputStyle={styles.input}
      />
    </QuestionScroll>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    kicker: {
      ...TYPOGRAPHY.kicker,
      color: c.fireText,
      marginBottom: SPACING.md,
    },
    meaningCard: {
      backgroundColor: c.white,
      borderRadius: RADIUS.xl,
      padding: SPACING.lg,
      alignItems: 'center',
      marginBottom: SPACING.md,
      borderWidth: 1,
      borderColor: c.gray[100],
      ...SHADOWS.md,
    },
    langIcon: {
      marginBottom: SPACING.xs,
    },
    meaningText: {
      fontSize: FONT_SIZE.xl,
      fontWeight: '800',
      color: c.midnight[800],
      textAlign: 'center',
      letterSpacing: -0.3,
    },
    input: {
      fontSize: FONT_SIZE.xl,
      fontWeight: '700',
      color: c.fireText,
      textAlign: 'center',
    },
  });
