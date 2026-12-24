import React, { useRef, useState } from 'react';
import { Keyboard, Platform, ScrollView, StyleSheet, TextInput, useWindowDimensions } from 'react-native';
import { FIELD, FONT } from '../../theme';
import { useTheme } from '../../theme/themeContext';
import { Exercise } from '../../data/types';
import { useChrome } from '../../hooks/useChrome';
import { useKeyboardUp } from '../../hooks/useKeyboardUp';
import { useKurdishTextInput } from '../../hooks/useKurdishTextInput';
import { useTrackContent } from '../../hooks/useTrackContent';
import { useLang } from '../../i18n/LanguageProvider';
import { exercisePrompt, exercisePromptKu, resolveTypedAnswer } from '../../i18n/content';
import { evaluateFillBlank, evaluateTypedAnswer } from '../../utils/answers';
import { haptics } from '../../utils/haptics';
import LetterKeys from '../lesson/LetterKeys';
import Prompt from '../lesson/Prompt';
import AboveKeyboard from '../ui/AboveKeyboard';
import AnswerFoot from './AnswerFoot';
import { AnswerHandler } from './answerTypes';
import { page } from './page';

interface Props {
  exercise: Exercise;
  onAnswer: AnswerHandler;
  disabled: boolean;
  /** Distance from the window top to this exercise's container (header + safe area). */
  keyboardVerticalOffset: number;
}

/** Below this height the keyboard leaves too little for the question and its answer at full size. */
const SHORT_PHONE = 720;

/**
 * The three exercises answered by typing: translate a line, fill a gap, or
 * write a word from its meaning. They differ in what they ask and in how
 * strictly they read the answer; the field, keys and buttons are the same.
 */
export default function TypedExercise({ exercise, onAnswer, disabled, keyboardVerticalOffset }: Props) {
  const { colors: c, scheme } = useTheme();
  const { t, lang } = useLang();
  const chrome = useChrome();
  const { vocabulary } = useTrackContent();
  const { value, inputRef, onChangeText, onSelectionChange, insert } = useKurdishTextInput();
  const [submitted, setSubmitted] = useState(false);
  const [focused, setFocused] = useState(false);
  const { height } = useWindowDimensions();
  const keyboardUp = useKeyboardUp();
  // On Android, Back puts the keyboard away and leaves the field its focus.
  const typing = Platform.OS === 'android' ? keyboardUp : focused;
  const cramped = typing && height < SHORT_PHONE;
  // A ref beside the state: two taps can arrive before the next render.
  const answered = useRef(false);

  const kind = {
    fill_blank: { taskKu: chrome.exFillKicker, task: t.exercises.fill, placeholder: t.exercises.answerPlaceholder },
    writing: { taskKu: chrome.exWriteKicker, task: t.exercises.write, placeholder: t.exercises.kurdishPlaceholder },
    translation: { taskKu: chrome.exTranslateKicker, task: t.exercises.translate, placeholder: t.exercises.answerPlaceholder },
  }[exercise.type as 'fill_blank' | 'writing' | 'translation'];
  const ku = exercise.type === 'writing' ? undefined : exercisePromptKu(exercise, lang);
  const text = exercisePrompt(exercise, lang);

  const finish = () => {
    answered.current = true;
    Keyboard.dismiss();
    setSubmitted(true);
  };
  const submit = () => {
    if (disabled || answered.current) return;
    // Empty field: focus the input (open the keyboard) instead of a dead no-op,
    // so Check always responds and the learner is never stuck.
    if (!value.trim()) { inputRef.current?.focus(); return; }
    finish();
    const correct = resolveTypedAnswer(exercise, lang);
    const result = exercise.type === 'fill_blank' ? evaluateFillBlank(exercise, value, correct, vocabulary) : evaluateTypedAnswer(value, correct, { vocabulary });
    if (result.correct) haptics.success(); else haptics.error();
    onAnswer(result.correct, result.note && { spelling: result.expected, note: result.note });
  };
  const giveUp = () => {
    if (disabled || answered.current) return;
    finish();
    onAnswer(false, { gaveUp: true });
  };

  return (
    <AboveKeyboard style={s.fill} keyboardVerticalOffset={keyboardVerticalOffset}>
      <ScrollView contentContainerStyle={[page.scroll, cramped && s.crampedPage]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Prompt taskKu={kind.taskKu} task={kind.task} ku={ku} text={text} compact={cramped} />
        <TextInput
          ref={inputRef}
          style={[s.input, { color: c.ink, backgroundColor: c.raised, borderColor: focused ? c.ink : c.line }, cramped && s.crampedInput]}
          placeholder={kind.placeholder}
          placeholderTextColor={c.ink2}
          selectionColor={c.ink}
          cursorColor={c.ink}
          keyboardAppearance={scheme}
          value={value}
          onChangeText={onChangeText}
          onSelectionChange={onSelectionChange}
          editable={!disabled && !submitted}
          autoFocus
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          autoCapitalize="none"
          autoCorrect={false}
          onSubmitEditing={submit}
          returnKeyType="done"
          enablesReturnKeyAutomatically
          accessibilityLabel={[kind.task, ku, text].filter(Boolean).join('. ')}
          maxFontSizeMultiplier={1.4}
        />
      </ScrollView>
      {!disabled && !submitted && <AnswerFoot onCheck={submit} onDontKnow={giveUp} tight={typing} low={cramped}><LetterKeys onInsert={insert} /></AnswerFoot>}
    </AboveKeyboard>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  input: { ...FIELD, minHeight: 66, paddingHorizontal: 16, paddingVertical: 14, borderWidth: 2, fontFamily: FONT.bold, fontSize: 24 },
  crampedPage: { paddingTop: 0, paddingBottom: 4, gap: 4 },
  crampedInput: { minHeight: 50, paddingVertical: 8, fontSize: 20 },
});
