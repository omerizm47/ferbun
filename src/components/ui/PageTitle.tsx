import React from 'react';
import { StyleSheet, View } from 'react-native';
import { GUTTER, MAX_WIDTH } from '../../theme';
import { useColors } from '../../theme/themeContext';
import { sentence } from './Ku';
import Txt from './Txt';

/** The name of a tab in Kurdish, with what it means. Without a taught name the gloss leads. */
export default function PageTitle({ ku, gloss, right }: { ku?: string; gloss: string; right?: React.ReactNode }) {
  const c = useColors();
  return (
    <View style={s.row}>
      <View style={s.text}>
        <Txt v={ku ? 'heading' : 'lead'} accessibilityRole="header">{ku ? sentence(ku) : gloss}</Txt>
        {ku ? <Txt color={c.ink2} style={s.gloss}>{gloss}</Txt> : null}
      </View>
      {right}
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', paddingHorizontal: GUTTER, paddingBottom: 18 },
  text: { flex: 1 },
  gloss: { marginTop: 2 },
});
