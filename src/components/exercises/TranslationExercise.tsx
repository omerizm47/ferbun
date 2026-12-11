import React, { useState, useMemo } from 'react';
import { TextInput, StyleSheet, KeyboardAvoidingView, Platform, Pressable, Keyboard } from 'react-native';
import { SPACING, RADIUS, FONT_SIZE, SHADOWS, ThemeColors } from '../../theme';
import { useTheme } from '../../theme/ThemeProvider';
import { Exercise } from '../../data/types';
import { haptics } from '../../utils/haptics';
import { evaluateTypedAnswer } from '../../utils/answers';
import { useKurdishTextInput } from '../../hooks/useKurdishTextInput';
import { useTrackContent } from '../../hooks/useTrackContent';
import { AnswerHandler } from './answerTypes';
import { useLang } from '../../i18n/LanguageProvider';
import { exercisePrompt, exercisePromptKu, resolveTypedAnswer } from '../../i18n/content';
import { useChrome } from '../../hooks/useChrome';
import { bilingualKicker } from '../../data/chrome';
import QuestionPrompt from './QuestionPrompt';
import Button from '../ui/Button';
import KurdishKeyboardRow from '../ui/KurdishKeyboardRow';

interface Props {
  exercise: Exercise;
  onAnswer: AnswerHandler;
  /** Distance from the window top to this exercise's container (header + safe area). */
  keyboardVerticalOffset?: number;
  disabled: boolean;
}

export default function TranslationExercise({ exercise, onAnswer, disabled, keyboardVerticalOffset = 0 }: Props) {
  const { colors: c, scheme } = useTheme();
  const { t, lang } = useLang();
  const chrome = useChrome();
  const { vocabulary } = useTrackContent();
  const styles = useMemo(() => makeStyles(c), [c]);
  const { value: input, inputRef, onChangeText, onSelectionChange, insert: handleInsert } = useKurdishTextInput();
  const [submitted, setSubmitted] = useState(false);
  const [focused, setFocused] = useState(false);
  const [showUpper, setShowUpper] = useState(false);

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
    <KeyboardAvoidingView style={styles.container} behavior={Platform.select({ ios: 'padding', android: 'height' })} keyboardVerticalOffset={keyboardVerticalOffset}>
      <Pressable onPress={Keyboard.dismiss} accessible={false}>
        <QuestionPrompt kicker={bilingualKicker(chrome.exTranslateKicker, t.exercises.translateKicker)} questionKu={exercisePromptKu(exercise, lang)} questionEn={exercisePrompt(exercise, lang)} />
      </Pressable>
      <TextInput
        ref={inputRef}
        style={[styles.input, focused && styles.inputFocused, submitted && styles.inputDisabled]}
        placeholder={t.exercises.typeAnswer}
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
      {!disabled && !submitted && (
        <KurdishKeyboardRow
          onInsert={handleInsert}
          showUppercase={showUpper}
          onToggleCase={() => setShowUpper((v) => !v)}
        />
      )}
      {!disabled && (
        <Button label={t.common.check} onPress={handleSubmit} haptic={false} style={styles.checkBtn} />
      )}
    </KeyboardAvoidingView>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  container: { flex: 1 },
  input: {
    borderWidth: 1.5, borderColor: c.gray[200], borderRadius: RADIUS.lg,
    padding: SPACING.md, fontSize: FONT_SIZE.lg, color: c.midnight[800],
    backgroundColor: c.white, ...SHADOWS.sm,
  },
  inputFocused: { borderColor: c.fire[400], backgroundColor: c.fireSoft },
  inputDisabled: { backgroundColor: c.gray[100], borderColor: c.gray[200] },
  checkBtn: { marginTop: SPACING.md },
});
