import React, { useState, useMemo } from 'react';
import { View, Text, TextInput, StyleSheet, KeyboardAvoidingView, Platform, Pressable, Keyboard } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { SPACING, RADIUS, FONT_SIZE, SHADOWS, TYPOGRAPHY, ThemeColors } from '../../theme';
import { useTheme } from '../../theme/ThemeProvider';
import { Exercise } from '../../data/types';
import { haptics } from '../../utils/haptics';
import { evaluateTypedAnswer } from '../../utils/answers';
import { useKurdishTextInput } from '../../hooks/useKurdishTextInput';
import { useTrackContent } from '../../hooks/useTrackContent';
import { AnswerHandler } from './answerTypes';
import { useLang } from '../../i18n/LanguageProvider';
import { exercisePrompt, resolveTypedAnswer } from '../../i18n/content';
import { useChrome } from '../../hooks/useChrome';
import { bilingualKicker } from '../../data/chrome';
import Button from '../ui/Button';
import KurdishKeyboardRow from '../ui/KurdishKeyboardRow';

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

export default function WritingExercise({ exercise, onAnswer, disabled, keyboardVerticalOffset = 0 }: Props) {
  const { colors: c, scheme } = useTheme();
  const { t, lang } = useLang();
  const chrome = useChrome();
  const { vocabulary } = useTrackContent();
  const styles = useMemo(() => makeStyles(c), [c]);
  const { value: input, inputRef, onChangeText, onSelectionChange, insert: handleInsert } = useKurdishTextInput();
  const [submitted, setSubmitted] = useState(false);
  const [focused, setFocused] = useState(false);
  const [showUpper, setShowUpper] = useState(false);

  const meaning = exercisePrompt(exercise, lang); // TR or EN meaning to display

  const handleSubmit = () => {
    if (disabled || submitted) return;
    // Empty field: focus the input (open the keyboard) instead of a dead no-op,
    // so Check always responds and the learner is never stuck.
    if (!input.trim()) { inputRef.current?.focus(); return; }
    Keyboard.dismiss();
    setSubmitted(true);
    const result = evaluateTypedAnswer(input, resolveTypedAnswer(exercise, lang), { vocabulary });
    if (result.correct) haptics.success(); else haptics.error();
    onAnswer(result.correct, result.correct && !result.exact ? { spelling: result.expected } : undefined);
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.select({ ios: 'padding', android: 'height' })}
      keyboardVerticalOffset={keyboardVerticalOffset}
    >
      <Pressable onPress={Keyboard.dismiss} accessible={false} style={styles.inner}>
        {/* Kicker */}
        <Text style={styles.kicker}>{bilingualKicker(chrome.exWriteKicker, t.exercises.writeKicker)}</Text>

        {/* Meaning card — big and centred */}
        <Animated.View entering={FadeInDown.duration(280)} style={styles.meaningCard}>
          <Ionicons name="language-outline" size={20} color={c.fire[500]} style={styles.langIcon} />
          <Text style={styles.meaningText}>{meaning}</Text>
        </Animated.View>

        {/* Input */}
        <TextInput
          ref={inputRef}
          style={[styles.input, focused && styles.inputFocused, submitted && styles.inputDisabled]}
          placeholder={t.exercises.writePlaceholder}
          placeholderTextColor={c.gray[400]}
          selectionColor={c.fire[500]}
          cursorColor={c.fire[500]}
          keyboardAppearance={scheme === 'dark' ? 'dark' : 'light'}
          value={input}
          onChangeText={onChangeText}
        onSelectionChange={onSelectionChange}
          editable={!disabled}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          autoCapitalize="none"
          autoCorrect={false}
          onSubmitEditing={handleSubmit}
          returnKeyType="done"
          enablesReturnKeyAutomatically
        />
      </Pressable>

      {/* Kurdish keyboard row */}
      {!disabled && !submitted && (
        <KurdishKeyboardRow
          onInsert={handleInsert}
          showUppercase={showUpper}
          onToggleCase={() => setShowUpper((v) => !v)}
        />
      )}

      {!disabled && (
        <View style={styles.btnWrap}>
          <Button
            label={t.common.check}
            onPress={handleSubmit}
            haptic={false}
          />
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    container: { flex: 1 },
    inner: { paddingHorizontal: 0 },
    kicker: {
      ...TYPOGRAPHY.kicker,
      color: c.fire[600],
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
      borderWidth: 1.5,
      borderColor: c.gray[200],
      borderRadius: RADIUS.lg,
      padding: SPACING.md,
      fontSize: FONT_SIZE.xl,
      fontWeight: '700',
      color: c.fire[600],
      backgroundColor: c.white,
      textAlign: 'center',
      ...SHADOWS.sm,
    },
    inputFocused: { borderColor: c.fire[400], backgroundColor: c.fireSoft },
    inputDisabled: { backgroundColor: c.gray[100], borderColor: c.gray[200] },
    btnWrap: { paddingTop: SPACING.md },
  });
