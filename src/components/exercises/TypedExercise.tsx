import React, { useState } from 'react';
import { Keyboard, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FIELD, FONT, GUTTER, MAX_WIDTH } from '../../theme';
import { useTheme } from '../../theme/themeContext';
import { Exercise } from '../../data/types';
import { useChrome } from '../../hooks/useChrome';
import { useKurdishTextInput } from '../../hooks/useKurdishTextInput';
import { useTrackContent } from '../../hooks/useTrackContent';
import { useLang } from '../../i18n/LanguageProvider';
import { exercisePrompt, exercisePromptKu, resolveTypedAnswer } from '../../i18n/content';
import { evaluateTypedAnswer } from '../../utils/answers';
import { haptics } from '../../utils/haptics';
import LetterKeys from '../lesson/LetterKeys';
import Prompt from '../lesson/Prompt';
import AboveKeyboard from '../ui/AboveKeyboard';
import Btn from '../ui/Btn';
import { AnswerHandler } from './answerTypes';
import { page } from './page';

interface Props {
  exercise: Exercise;
  onAnswer: AnswerHandler;
  disabled: boolean;
  /** Distance from the window top to this exercise's container (header + safe area). */
  keyboardVerticalOffset: number;
}

/**
 * The three exercises answered by typing: translate a line, fill a gap, or
 * write a word from its meaning. They differ in what they ask and in how
 * strictly they read the answer; the field, keys and button are the same.
 */
export default function TypedExercise({ exercise, onAnswer, disabled, keyboardVerticalOffset }: Props) {
  const { colors: c, scheme } = useTheme();
  const { t, lang } = useLang();
  const chrome = useChrome();
  const insets = useSafeAreaInsets();
  const { vocabulary } = useTrackContent();
  const { value, inputRef, onChangeText, onSelectionChange, insert } = useKurdishTextInput();
  const [submitted, setSubmitted] = useState(false);
  const [focused, setFocused] = useState(false);

  const kind = {
    fill_blank: { taskKu: chrome.exFillKicker, task: t.exercises.fill, placeholder: t.exercises.answerPlaceholder },
    writing: { taskKu: chrome.exWriteKicker, task: t.exercises.write, placeholder: t.exercises.kurdishPlaceholder },
    translation: { taskKu: chrome.exTranslateKicker, task: t.exercises.translate, placeholder: t.exercises.answerPlaceholder },
  }[exercise.type as 'fill_blank' | 'writing' | 'translation'];
  const ku = exercise.type === 'writing' ? undefined : exercisePromptKu(exercise, lang);
  const text = exercisePrompt(exercise, lang);

  const submit = () => {
    if (disabled || submitted) return;
    // Empty field: focus the input (open the keyboard) instead of a dead no-op,
    // so Check always responds and the learner is never stuck.
    if (!value.trim()) { inputRef.current?.focus(); return; }
    Keyboard.dismiss();
    setSubmitted(true);
    // Grammar gaps are read strictly: there the accent is the thing being tested.
    const result = evaluateTypedAnswer(value, resolveTypedAnswer(exercise, lang), { strict: exercise.type === 'fill_blank', vocabulary });
    if (result.correct) haptics.success(); else haptics.error();
    onAnswer(result.correct, result.correct && !result.exact ? { spelling: result.expected } : undefined);
  };

  return (
    <AboveKeyboard style={s.fill} keyboardVerticalOffset={keyboardVerticalOffset}>
      <ScrollView contentContainerStyle={page.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Prompt taskKu={kind.taskKu} task={kind.task} ku={ku} text={text} />
        <TextInput
          ref={inputRef}
          style={[s.input, { color: c.ink, backgroundColor: c.raised, borderColor: focused ? c.ink : c.line }]}
          placeholder={kind.placeholder}
          placeholderTextColor={c.ink2}
          selectionColor={c.ink}
          cursorColor={c.ink}
          keyboardAppearance={scheme}
          value={value}
          onChangeText={onChangeText}
          onSelectionChange={onSelectionChange}
          editable={!disabled}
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
      {!disabled && !submitted && (
        <View style={[s.foot, { paddingBottom: focused ? 10 : insets.bottom + 14 }]}>
          <LetterKeys onInsert={insert} />
          <Btn label={t.common.check} onPress={submit} feel="none" />
        </View>
      )}
    </AboveKeyboard>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  input: { ...FIELD, minHeight: 66, paddingHorizontal: 16, paddingVertical: 14, borderWidth: 2, fontFamily: FONT.bold, fontSize: 24 },
  foot: { paddingHorizontal: GUTTER, gap: 12, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
});
