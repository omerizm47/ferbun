import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { VocabWord } from '../../data/types';
import { SPACING, RADIUS, FONT_SIZE, SHADOWS, ThemeColors } from '../../theme';
import { useColors } from '../../theme/ThemeProvider';
import { useLang } from '../../i18n/LanguageProvider';
import { vocabGloss } from '../../i18n/content';
import PressableScale from '../ui/PressableScale';
import { Stage, stageColor, stageLabel } from './stage';

interface Props {
  word: VocabWord;
  stage: Stage;
  /** Has to be the same function on every render: the row is memoised. */
  onOpen: (word: VocabWord) => void;
}

function WordRow({ word, stage, onOpen }: Props) {
  const c = useColors();
  const { t, lang } = useLang();
  const s = useMemo(() => makeStyles(c), [c]);
  const gloss = vocabGloss(word, lang);
  const status = stageLabel(stage, t);
  return (
    <PressableScale style={s.row} onPress={() => onOpen(word)} accessibilityLabel={`${word.wordKu}, ${gloss}. ${status}`}>
      <View style={s.words}>
        <Text style={s.taught}>{word.wordKu}</Text>
        <Text style={s.gloss}>{gloss}</Text>
        <View style={s.status}>
          <View style={[s.dot, { backgroundColor: stageColor(stage, c) }]} />
          <Text style={s.statusText}>{status}</Text>
        </View>
      </View>
      <Ionicons name="chevron-forward" size={16} color={c.gray[400]} />
    </PressableScale>
  );
}

export default React.memo(WordRow);

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, backgroundColor: c.white, paddingHorizontal: SPACING.md, paddingVertical: 12, borderRadius: RADIUS.lg, marginBottom: 8, borderWidth: 1, borderColor: c.gray[100], ...SHADOWS.sm },
  words: { flex: 1 },
  taught: { fontSize: FONT_SIZE.md, fontWeight: '800', color: c.midnight[800] },
  gloss: { fontSize: FONT_SIZE.sm, color: c.gray[500], marginTop: 2 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { flex: 1, fontSize: FONT_SIZE.xs, color: c.gray[500] },
});
