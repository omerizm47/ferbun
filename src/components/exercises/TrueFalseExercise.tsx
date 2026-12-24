import React, { useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Exercise } from '../../data/types';
import { useChrome } from '../../hooks/useChrome';
import { useLang } from '../../i18n/LanguageProvider';
import { exercisePrompt, exercisePromptKu } from '../../i18n/content';
import { useColors } from '../../theme/themeContext';
import { haptics } from '../../utils/haptics';
import Prompt from '../lesson/Prompt';
import Icon from '../ui/Icon';
import { sentence } from '../ui/Ku';
import Press from '../ui/Press';
import Txt from '../ui/Txt';
import { AnswerHandler } from './answerTypes';
import { page } from './page';

interface Props { exercise: Exercise; onAnswer: AnswerHandler; disabled: boolean }

export default function TrueFalseExercise({ exercise, onAnswer, disabled }: Props) {
  const c = useColors();
  const { t, lang } = useLang();
  const chrome = useChrome();
  const [selected, setSelected] = useState<string | null>(null);
  // Two quick taps can both arrive before `disabled` does; only the first counts.
  const answered = useRef(false);
  const choices = [
    { key: 'True', ku: chrome.trueLabel, gloss: t.exercises.true, icon: 'check' as const },
    { key: 'False', ku: chrome.falseLabel, gloss: t.exercises.false, icon: 'close' as const },
  ];

  const choose = (answer: string) => {
    if (disabled || answered.current) return;
    answered.current = true;
    setSelected(answer);
    const isCorrect = answer === exercise.correctAnswer;
    if (isCorrect) haptics.success(); else haptics.error();
    onAnswer(isCorrect);
  };

  return (
    <ScrollView contentContainerStyle={page.scroll} showsVerticalScrollIndicator={false}>
      <Prompt taskKu={chrome.exTrueFalseKicker} task={t.exercises.trueFalse} ku={exercisePromptKu(exercise, lang)} text={exercisePrompt(exercise, lang)} />
      <View style={s.pair}>
        {choices.map((choice) => {
          const right = disabled && choice.key === exercise.correctAnswer;
          const wrong = disabled && !right && selected === choice.key;
          const ink = right ? c.rightInk : wrong ? c.wrongInk : disabled ? c.ink2 : c.ink;
          return (
            <Press
              key={choice.key}
              feel="none"
              disabled={disabled}
              onPress={() => choose(choice.key)}
              style={[s.half, { backgroundColor: right ? c.rightWash : wrong ? c.wrongWash : disabled ? 'transparent' : c.raised, borderColor: right ? c.rightInk : wrong ? c.wrongInk : c.line }]}
              accessibilityLabel={[choice.ku, choice.gloss, right && t.exercises.rightA11y, wrong && t.exercises.wrongA11y].filter(Boolean).join(', ')}
              accessibilityState={{ disabled, selected: selected === choice.key }}
            >
              <Icon name={choice.icon} color={ink} size={34} weight={2.8} />
              {choice.ku ? <Txt v="lead" color={ink}>{sentence(choice.ku)}</Txt> : null}
              <Txt v={choice.ku ? 'small' : 'strong'} color={ink}>{choice.gloss}</Txt>
            </Press>
          );
        })}
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  pair: { flexDirection: 'row', gap: 10 },
  half: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4, minHeight: 148, paddingVertical: 18, borderWidth: 1.5 },
});
