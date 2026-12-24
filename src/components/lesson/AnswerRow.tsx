import React from 'react';
import { StyleSheet } from 'react-native';
import { useColors } from '../../theme/themeContext';
import { useT } from '../../i18n/LanguageProvider';
import Icon from '../ui/Icon';
import Press from '../ui/Press';
import Txt from '../ui/Txt';

/** open: can be chosen. right / wrong: the verdict. rest: another answer, once one has been given. */
export type AnswerState = 'open' | 'right' | 'wrong' | 'rest';

export default function AnswerRow({ label, state, onPress }: { label: string; state: AnswerState; onPress: () => void }) {
  const c = useColors();
  const t = useT();
  const look = {
    open: { ground: c.raised, edge: c.line, ink: c.ink },
    right: { ground: c.rightWash, edge: c.rightInk, ink: c.rightInk },
    wrong: { ground: c.wrongWash, edge: c.wrongInk, ink: c.wrongInk },
    rest: { ground: 'transparent', edge: c.line, ink: c.ink2 },
  }[state];
  const verdict = state === 'right' ? `, ${t.exercises.rightA11y}` : state === 'wrong' ? `, ${t.exercises.wrongA11y}` : '';
  return (
    <Press
      onPress={onPress}
      feel="none"
      disabled={state !== 'open'}
      style={[s.row, { backgroundColor: look.ground, borderColor: look.edge }]}
      accessibilityLabel={label + verdict}
      accessibilityState={{ disabled: state !== 'open', selected: state === 'right' }}
    >
      <Txt v="strong" color={look.ink} style={s.label}>{label}</Txt>
      {state === 'right' && <Icon name="check" color={look.ink} weight={3} />}
      {state === 'wrong' && <Icon name="close" color={look.ink} weight={3} />}
    </Press>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingVertical: 12, paddingHorizontal: 18, borderWidth: 1.5 },
  label: { flex: 1 },
});
