import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { FONT } from '../../theme';
import { useColors } from '../../theme/themeContext';
import { useT } from '../../i18n/LanguageProvider';
import Press from '../ui/Press';
import Txt from '../ui/Txt';

const SMALL = ['ê', 'î', 'û', 'ş', 'ç', 'x', 'q'];
const CAPITAL = ['Ê', 'Î', 'Û', 'Ş', 'Ç', 'X', 'Q'];

/** The letters an English or Turkish keyboard hides, within reach of the thumb. */
export default function LetterKeys({ onInsert }: { onInsert: (char: string) => void }) {
  const c = useColors();
  const t = useT();
  const [capital, setCapital] = useState(false);
  return (
    <View style={s.row}>
      {(capital ? CAPITAL : SMALL).map((char) => (
        <Press key={char} onPress={() => onInsert(char)} style={[s.key, { backgroundColor: c.raised, borderColor: c.line }]} accessibilityLabel={t.exercises.insertA11y(char)}>
          <Txt v="strong" style={s.char}>{char}</Txt>
        </Press>
      ))}
      <Press onPress={() => setCapital((v) => !v)} style={[s.key, { borderColor: c.line }]} accessibilityLabel={capital ? t.exercises.smallLetters : t.exercises.capitals} accessibilityState={{ selected: capital }}>
        <Txt v="smallStrong" color={c.ink2}>{capital ? 'ê' : 'Ê'}</Txt>
      </Press>
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', gap: 5 },
  key: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5 },
  char: { fontFamily: FONT.bold, fontSize: 19 },
});
