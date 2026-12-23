import React from 'react';
import { Exercise } from '../../data/types';
import { useLang } from '../../i18n/LanguageProvider';
import { exercisePrompt, exercisePromptKu } from '../../i18n/content';
import { useChrome } from '../../hooks/useChrome';
import { bilingualKicker } from '../../data/chrome';
import { AnswerHandler } from './answerTypes';
import QuestionPrompt from './QuestionPrompt';
import QuestionScroll from './QuestionScroll';
import TypedAnswer from './TypedAnswer';

interface Props {
  exercise: Exercise;
  onAnswer: AnswerHandler;
  disabled: boolean;
  /** Distance from the window top to this exercise's container (header + safe area). */
  keyboardVerticalOffset?: number;
}

export default function FillBlankExercise({ exercise, onAnswer, disabled, keyboardVerticalOffset }: Props) {
  const { t, lang } = useLang();
  const chrome = useChrome();
  return (
    <QuestionScroll avoidKeyboard keyboardVerticalOffset={keyboardVerticalOffset}>
      <QuestionPrompt kicker={bilingualKicker(chrome.exFillKicker, t.exercises.fillKicker)} questionKu={exercisePromptKu(exercise, lang)} questionEn={exercisePrompt(exercise, lang)} />
      <TypedAnswer exercise={exercise} onAnswer={onAnswer} disabled={disabled} placeholder={t.exercises.fillBlank} />
    </QuestionScroll>
  );
}
