import React, { useMemo, useRef, useState } from 'react';
import { Keyboard, StyleProp, StyleSheet, TextInput, TextStyle } from 'react-native';
import { SPACING, RADIUS, FONT_SIZE, SHADOWS, ThemeColors } from '../../theme';
import { useTheme } from '../../theme/ThemeProvider';
import { Exercise } from '../../data/types';
import { haptics } from '../../utils/haptics';
import { evaluateFillBlank, evaluateTypedAnswer } from '../../utils/answers';
import { useKurdishTextInput } from '../../hooks/useKurdishTextInput';
import { useTrackContent } from '../../hooks/useTrackContent';
import { useLang } from '../../i18n/LanguageProvider';
import { resolveTypedAnswer } from '../../i18n/content';
import KurdishKeyboardRow from '../ui/KurdishKeyboardRow';
import AnswerActions from './AnswerActions';
import { AnswerHandler } from './answerTypes';

interface Props {
  exercise: Exercise;
  onAnswer: AnswerHandler;
  disabled: boolean;
  placeholder: string;
  inputStyle?: StyleProp<TextStyle>;
}

/**
 * The answering half of every typed question: the field, the Kurdish letter
 * row, Check and "I don't know". The exercises around it differ only in how
 * they put the question.
 */
export default function TypedAnswer({ exercise, onAnswer, disabled, placeholder, inputStyle }: Props) {
  const { colors: c, scheme } = useTheme();
  const { t, lang } = useLang();
  const { vocabulary } = useTrackContent();
  const styles = useMemo(() => makeStyles(c), [c]);
  const { value: input, inputRef, onChangeText, onSelectionChange, insert } = useKurdishTextInput();
  const [submitted, setSubmitted] = useState(false);
  const [focused, setFocused] = useState(false);
  const [showUpper, setShowUpper] = useState(false);
  // A ref, not the state above: two taps can arrive before the next render.
  const answered = useRef(false);

  const finish = () => {
    answered.current = true;
    Keyboard.dismiss();
    setSubmitted(true);
  };

  const handleSubmit = () => {
    if (disabled || answered.current) return;
    // Empty field: focus the input (open the keyboard) instead of a dead no-op,
    // so Check always responds and the learner is never stuck.
    if (!input.trim()) { inputRef.current?.focus(); return; }
    finish();
    const correct = resolveTypedAnswer(exercise, lang);
    const result = exercise.type === 'fill_blank'
      ? evaluateFillBlank(exercise, input, correct, vocabulary)
      : evaluateTypedAnswer(input, correct, { vocabulary });
    if (result.correct) haptics.success(); else haptics.error();
    onAnswer(result.correct, result.note && { spelling: result.expected, note: result.note });
  };

  const handleDontKnow = () => {
    if (disabled || answered.current) return;
    finish();
    onAnswer(false, { gaveUp: true });
  };

  const open = !disabled && !submitted;
  return (
    <>
      <TextInput
        ref={inputRef}
        style={[styles.input, inputStyle, focused && styles.inputFocused, !open && styles.inputDisabled]}
        placeholder={placeholder}
        placeholderTextColor={c.gray[400]}
        selectionColor={c.fire[500]}
        cursorColor={c.fire[500]}
        keyboardAppearance={scheme === 'dark' ? 'dark' : 'light'}
        value={input}
        onChangeText={onChangeText}
        onSelectionChange={onSelectionChange}
        editable={open}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        autoCapitalize="none"
        autoCorrect={false}
        onSubmitEditing={handleSubmit}
        returnKeyType="done"
        enablesReturnKeyAutomatically
        accessibilityLabel={t.exercises.answerFieldA11y}
      />
      {open && (
        <>
          <KurdishKeyboardRow
            onInsert={insert}
            showUppercase={showUpper}
            onToggleCase={() => setShowUpper((v) => !v)}
          />
          <AnswerActions onCheck={handleSubmit} onDontKnow={handleDontKnow} />
        </>
      )}
    </>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  input: {
    borderWidth: 1.5, borderColor: c.gray[200], borderRadius: RADIUS.lg,
    padding: SPACING.md, fontSize: FONT_SIZE.lg, color: c.midnight[800],
    backgroundColor: c.white, ...SHADOWS.sm,
  },
  inputFocused: { borderColor: c.fire[400], backgroundColor: c.fireSoft },
  inputDisabled: { backgroundColor: c.gray[100], borderColor: c.gray[200] },
});
