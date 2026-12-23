import React, { useState, useMemo, useRef } from 'react';
import { View, StyleSheet } from 'react-native';
import { SPACING } from '../../theme';
import { Exercise } from '../../data/types';
import { shuffle } from '../../utils/shuffle';
import { haptics } from '../../utils/haptics';
import { useLang } from '../../i18n/LanguageProvider';
import { resolveChoices, exercisePrompt, exercisePromptKu } from '../../i18n/content';
import { useChrome } from '../../hooks/useChrome';
import { bilingualKicker } from '../../data/chrome';
import QuestionPrompt from './QuestionPrompt';
import QuestionScroll from './QuestionScroll';
import OptionRow, { OptionState } from './OptionRow';

interface Props {
  exercise: Exercise;
  onAnswer: (correct: boolean) => void;
  disabled: boolean;
}

const LIST_MARK = /\s*[,;/]\s*/;

/**
 * How the options read while the question is open. "warm, hot" among three
 * single words is picked without reading any of them, so when the right option
 * is the only one that lists several meanings, it shows its first one alone.
 * The whole gloss appears with the answer.
 */
function openLabels(options: string[], isCorrect: (option: string) => boolean): Map<string, string> {
  const labels = new Map(options.map((o) => [o, o]));
  const lists = options.filter((o) => LIST_MARK.test(o));
  if (lists.length === 1 && isCorrect(lists[0])) {
    const first = lists[0].split(LIST_MARK)[0];
    if (first && !options.includes(first)) labels.set(lists[0], first);
  }
  return labels;
}

export default function MultipleChoiceExercise({ exercise, onAnswer, disabled }: Props) {
  const { t, lang } = useLang();
  const chrome = useChrome();
  const [selected, setSelected] = useState<string | null>(null);
  // Two quick taps can both arrive before `disabled` does; only the first counts.
  const answered = useRef(false);

  // Options + correct answer resolve together from the active language so a
  // multiple-choice answer can never desync across locales.
  const { options: localizedOptions, correct } = resolveChoices(exercise, lang);
  const isCorrectOption = (o: string) => (Array.isArray(correct) ? correct.includes(o) : o === correct);

  // Shuffle once per exercise (and language) so the correct answer's position
  // varies but stays stable across re-renders of the same question.
  // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional: re-shuffle only when the exercise or language changes
  const options = useMemo(() => shuffle(localizedOptions ?? []), [exercise.id, lang]);

  const labels = openLabels(options, isCorrectOption);

  const handleSelect = (option: string) => {
    if (disabled || answered.current) return;
    answered.current = true;
    setSelected(option);
    const isCorrect = isCorrectOption(option);
    if (isCorrect) haptics.success(); else haptics.error();
    onAnswer(isCorrect);
  };

  return (
    <QuestionScroll>
      <QuestionPrompt kicker={bilingualKicker(chrome.exChooseKicker, t.exercises.chooseKicker)} questionKu={exercisePromptKu(exercise, lang)} questionEn={exercisePrompt(exercise, lang)} />
      <View style={styles.options}>
        {options.map((option, index) => {
          const isSelected = selected === option;
          const isCorrect = isCorrectOption(option);
          const state: OptionState = disabled
            ? (isCorrect ? 'correct' : isSelected ? 'wrong' : 'idle')
            : (isSelected ? 'selected' : 'idle');
          return (
            <OptionRow
              key={index}
              index={index}
              label={disabled ? option : (labels.get(option) ?? option)}
              state={state}
              onPress={() => handleSelect(option)}
              disabled={disabled}
            />
          );
        })}
      </View>
    </QuestionScroll>
  );
}

const styles = StyleSheet.create({
  options: { gap: SPACING.sm },
});
