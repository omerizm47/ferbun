import React from 'react';
import { StyleSheet, View } from 'react-native';
import { GUTTER } from '../../theme';
import { useColors } from '../../theme/themeContext';
import { MotifName } from '../../kilim/motifs';
import { palette } from '../../kilim/palettes';
import Motif from '../kilim/Motif';
import Btn from './Btn';
import { sentence } from './Ku';
import Txt from './Txt';

interface Props {
  /** Drawn as an outline on the loom: something not woven yet. */
  motif?: MotifName;
  titleKu?: string;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
}

/** Nothing to show, said plainly, with the way on. */
export default function EmptyState({ motif = 'chest', titleKu, title, message, actionLabel, onAction }: Props) {
  const c = useColors();
  return (
    <View style={s.wrap}>
      <Motif name={motif} palette={palette(0)} width={132} mode="bare" />
      {titleKu ? <Txt v="heading" center style={s.ku}>{sentence(titleKu)}</Txt> : null}
      <Txt v="strong" center style={!titleKu && s.ku}>{title}</Txt>
      {message ? <Txt color={c.ink2} center style={s.message}>{message}</Txt> : null}
      {actionLabel && onAction ? <Btn label={actionLabel} onPress={onAction} style={s.action} /> : null}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: GUTTER * 2, paddingBottom: 60 },
  ku: { marginTop: 18 },
  message: { marginTop: 6, maxWidth: 320 },
  action: { marginTop: 26, alignSelf: 'stretch' },
});
