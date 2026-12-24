import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useColors } from '../../theme/themeContext';
import { sentence } from '../ui/Ku';
import Txt from '../ui/Txt';
import Word from '../ui/Word';

/** What to do, said in both languages, then the thing to do it with. */
export default function Prompt({ taskKu, task, ku, text }: { taskKu: string; task: string; ku?: string; text?: string }) {
  const c = useColors();
  // "ew = he, she, it" states a meaning: only the half before the sign is Kurdish.
  // Two statements in one line cannot be split that way and stay in the text face.
  const parts = ku?.split(' = ') ?? [];
  const taught = parts.length > 2 ? undefined : parts[0];
  const claim = parts.length > 2 ? ku : parts[1] && `= ${parts[1]}`;
  return (
    <View style={s.wrap}>
      <Txt color={c.ink2}>
        {taskKu ? <Txt v="strong" color={c.ink}>{`${sentence(taskKu)}  `}</Txt> : null}
        {task}
      </Txt>
      {taught ? <Word max={36} style={s.ku}>{taught}</Word> : null}
      {claim ? <Txt v="lead" style={s.support}>{claim}</Txt> : null}
      {text ? <Txt v={ku ? 'body' : 'lead'} color={ku ? c.ink2 : c.ink} style={ku ? s.support : s.question}>{text}</Txt> : null}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { marginBottom: 26 },
  ku: { marginTop: 14 },
  support: { marginTop: 6 },
  question: { marginTop: 12 },
});
