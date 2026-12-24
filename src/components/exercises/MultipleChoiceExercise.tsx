import React, { useMemo, useRef, useState } from 'react';
import { ScrollView } from 'react-native';
import { Exercise } from '../../data/types';
import { useChrome } from '../../hooks/useChrome';
import { useLang } from '../../i18n/LanguageProvider';
import { exercisePrompt, exercisePromptKu, resolveChoices } from '../../i18n/content';
import { haptics } from '../../utils/haptics';
import { shuffle } from '../../utils/shuffle';
import AnswerRow, { AnswerState } from '../lesson/AnswerRow';
import Prompt from '../lesson/Prompt';
import { AnswerHandler } from './answerTypes';
import { page } from './page';

interface Props {
  exercise: Exercise;
  onAnswer: AnswerHandler;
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

  const choose = (option: string) => {
    if (disabled || answered.current) return;
    answered.current = true;
    setSelected(option);
    const isCorrect = isCorrectOption(option);
    if (isCorrect) haptics.success(); else haptics.error();
    onAnswer(isCorrect);
  };

  const stateOf = (option: string): AnswerState => {
    if (!disabled) return 'open';
    return isCorrectOption(option) ? 'right' : selected === option ? 'wrong' : 'rest';
  };

  return (
    <ScrollView contentContainerStyle={page.scroll} showsVerticalScrollIndicator={false}>
      <Prompt taskKu={chrome.exChooseKicker} task={t.exercises.choose} ku={exercisePromptKu(exercise, lang)} text={exercisePrompt(exercise, lang)} />
      {options.map((option, i) => <AnswerRow key={i} label={disabled ? option : labels.get(option) ?? option} state={stateOf(option)} onPress={() => choose(option)} />)}
    </ScrollView>
  );
}
