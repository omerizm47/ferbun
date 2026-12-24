import React from 'react';
import { Exercise } from '../../data/types';
import { AnswerHandler } from './answerTypes';
import MatchPairsExercise from './MatchPairsExercise';
import MultipleChoiceExercise from './MultipleChoiceExercise';
import TrueFalseExercise from './TrueFalseExercise';
import TypedExercise from './TypedExercise';
import WordOrderExercise from './WordOrderExercise';

/** One question, drawn the way its type asks. Give it a fresh key each time, so no answer leaks into the next one. */
export default function Question({ keyboardVerticalOffset, ...question }: {
  exercise: Exercise;
  onAnswer: AnswerHandler;
  disabled: boolean;
  /** Distance from the window top to the question, which typed ones need to stay above the keyboard. */
  keyboardVerticalOffset: number;
}) {
  switch (question.exercise.type) {
    case 'multiple_choice': return <MultipleChoiceExercise {...question} />;
    case 'true_false': return <TrueFalseExercise {...question} />;
    case 'match_pairs': return <MatchPairsExercise {...question} />;
    case 'word_order': return <WordOrderExercise {...question} />;
    default: return <TypedExercise {...question} keyboardVerticalOffset={keyboardVerticalOffset} />;
  }
}
