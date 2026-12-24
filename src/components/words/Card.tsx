import React from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useColors } from '../../theme/themeContext';
import { useTrackContent } from '../../hooks/useTrackContent';
import { useT } from '../../i18n/LanguageProvider';
import type { VocabWord } from '../../data/types';
import { MotifName } from '../../kilim/motifs';
import { Palette } from '../../kilim/palettes';
import Motif from '../kilim/Motif';
import { LISTEN_SIZE } from '../vocab/ListenButton';
import type { WordFacts } from '../vocab/useWordFacts';
import Txt from '../ui/Txt';
import Word from '../ui/Word';

interface Props {
  word: VocabWord;
  facts: WordFacts;
  /** front asks, back answers. */
  side: 'front' | 'back';
  /** Ask with the meaning and answer with the Kurdish. */
  reversed: boolean;
  /** The figure of the word's theme. */
  motif: MotifName;
  dyes: Palette;
}

/** The small print under the word: on the front only what makes the question fair, on the back all there is. */
export function smallPrint(facts: WordFacts, side: 'front' | 'back', reversed: boolean): string[] {
  const lines = side === 'back'
    ? [facts.grammar, facts.sense === facts.partOfSpeech ? undefined : facts.sense, facts.also]
    : reversed ? [facts.partOfSpeech, facts.also] : [facts.gender, facts.sense];
  return lines.filter((line): line is string => !!line);
}

/** One face of a word card. Plain on purpose: the word is the only thing to look at. */
function Card({ word, facts, side, reversed, motif, dyes }: Props) {
  const c = useColors();
  const t = useT();
  const front = side === 'front';
  const showsKurdish = front !== reversed;
  const { example } = facts;
  // At the usual size the text stands clear of the listen button in the corner.
  // Larger text can fill the card, and then it has to begin below the button.
  const recorded = useTrackContent().getRecording(word.id) !== undefined;
  const below = useWindowDimensions().fontScale > 1 && recorded && (showsKurdish || !front);

  return (
    <View style={[s.card, { backgroundColor: c.raised, borderColor: c.line }]}>
      {front && <View style={s.emblem}><Motif name={motif} palette={dyes} width={72} /></View>}
      {/* It all fits at usual sizes; a long word in large letters can be scrolled. */}
      <ScrollView contentContainerStyle={[s.middle, below && s.below]} showsVerticalScrollIndicator={false} bounces={false}>
        {!front && <Txt v="lead" color={c.ink2} center>{reversed ? facts.gloss : word.wordKu}</Txt>}
        {showsKurdish ? <Word center>{word.wordKu}</Word> : <Txt v="lead" center style={s.meaning}>{facts.gloss}</Txt>}
        {!front && facts.arabic ? <Txt v="lead" color={c.ink2} center style={s.arabic}>{facts.arabic}</Txt> : null}
        {smallPrint(facts, side, reversed).map((line) => <Txt key={line} color={c.ink2} center style={s.under}>{line}</Txt>)}
        {!front && facts.awaitingReview ? <Txt v="small" color={c.ink2} center style={s.under}>{t.words.unconfirmed}</Txt> : null}
        {!front && example ? (
          <View style={[s.example, { borderTopColor: c.line }]}>
            <Txt v="strong" center>{example.ku}</Txt>
            {example.gloss ? <Txt color={c.ink2} center>{example.gloss}</Txt> : null}
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}
export default React.memo(Card);

const s = StyleSheet.create({
  card: { flex: 1, borderWidth: 1.5 },
  emblem: { position: 'absolute', top: 32, left: 0, right: 0, alignItems: 'center' },
  middle: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, paddingVertical: 16 },
  below: { paddingTop: LISTEN_SIZE + 6 },
  meaning: { fontSize: 28, lineHeight: 38, marginTop: 6 },
  arabic: { fontSize: 26, lineHeight: 40, marginTop: 4 },
  under: { marginTop: 6 },
  example: { borderTopWidth: 1.5, marginTop: 24, paddingTop: 18, gap: 2, alignSelf: 'stretch' },
});
