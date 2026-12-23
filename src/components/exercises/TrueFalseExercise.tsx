import React, { useState, useMemo, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SPACING, RADIUS, FONT_SIZE, SHADOWS, ThemeColors } from '../../theme';
import { useColors } from '../../theme/ThemeProvider';
import { Exercise } from '../../data/types';
import { haptics } from '../../utils/haptics';
import { useLang } from '../../i18n/LanguageProvider';
import { exercisePrompt, exercisePromptKu } from '../../i18n/content';
import { useChrome } from '../../hooks/useChrome';
import { bilingualKicker } from '../../data/chrome';
import QuestionPrompt from './QuestionPrompt';
import QuestionScroll from './QuestionScroll';
import UpperText from '../ui/UpperText';
import { OptionState, optionA11yLabel } from './OptionRow';

interface Props { exercise: Exercise; onAnswer: (correct: boolean) => void; disabled: boolean; }

export default function TrueFalseExercise({ exercise, onAnswer, disabled }: Props) {
  const c = useColors();
  const { t, lang } = useLang();
  const chrome = useChrome();
  const styles = useMemo(() => makeStyles(c), [c]);
  const [selected, setSelected] = useState<string | null>(null);
  // Two quick taps can both arrive before `disabled` does; only the first counts.
  const answered = useRef(false);
  const CHOICES = [
    { key: 'True', ku: chrome.trueLabel, en: t.exercises.true, icon: 'checkmark-circle' as const },
    { key: 'False', ku: chrome.falseLabel, en: t.exercises.false, icon: 'close-circle' as const },
  ];
  const handleSelect = (answer: string) => {
    if (disabled || answered.current) return;
    answered.current = true;
    setSelected(answer);
    const isCorrect = answer === exercise.correctAnswer;
    if (isCorrect) haptics.success(); else haptics.error();
    onAnswer(isCorrect);
  };
  return (
    <QuestionScroll>
      <QuestionPrompt kicker={bilingualKicker(chrome.exTrueFalseKicker, t.exercises.trueFalseKicker)} questionKu={exercisePromptKu(exercise, lang)} questionEn={exercisePrompt(exercise, lang)} />
      <View style={styles.row}>
        {CHOICES.map((choice) => {
          const isSelected = selected === choice.key;
          const isCorrect = choice.key === exercise.correctAnswer;
          const state: OptionState = disabled
            ? (isCorrect ? 'correct' : isSelected ? 'wrong' : 'idle')
            : (isSelected ? 'selected' : 'idle');
          const look = {
            idle: { border: c.gray[200], bg: c.white, ink: c.gray[400] },
            selected: { border: c.fire[400], bg: c.fireSoft, ink: c.fireText },
            correct: { border: c.success, bg: c.successBg, ink: c.success },
            wrong: { border: c.error, bg: c.errorBg, ink: c.error },
          }[state];
          return (
            <TouchableOpacity
              key={choice.key}
              style={[styles.card, SHADOWS.sm, { borderColor: look.border, backgroundColor: look.bg }]}
              onPress={() => handleSelect(choice.key)}
              activeOpacity={disabled ? 1 : 0.8}
              accessibilityRole="button"
              accessibilityLabel={optionA11yLabel(choice.ku ? `${choice.ku}, ${choice.en}` : choice.en, state, t)}
              accessibilityState={{ selected: isSelected || state === 'correct', disabled }}
            >
              <Ionicons name={choice.icon} size={34} color={look.ink} />
              {/* Two cards share the row, so a word that outgrows its half shrinks to fit it. */}
              {choice.ku ? <Text style={[styles.ku, { color: look.ink }]} numberOfLines={1} adjustsFontSizeToFit>{choice.ku}</Text> : null}
              <UpperText style={styles.en} numberOfLines={1} adjustsFontSizeToFit>{choice.en}</UpperText>
            </TouchableOpacity>
          );
        })}
      </View>
    </QuestionScroll>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  row: { flexDirection: 'row', gap: SPACING.md },
  card: { flex: 1, paddingVertical: SPACING.xl, paddingHorizontal: SPACING.sm, borderRadius: RADIUS.lg, borderWidth: 1.5, alignItems: 'center', gap: 6 },
  ku: { fontSize: FONT_SIZE.xl, fontWeight: '800' },
  en: { fontSize: FONT_SIZE.xs, fontWeight: '600', color: c.gray[500], letterSpacing: 1 },
});
