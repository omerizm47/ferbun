import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useColors } from '../../theme/themeContext';
import { useLang } from '../../i18n/LanguageProvider';
import { vocabExample, vocabGloss } from '../../i18n/content';
import { partOfSpeechLabel } from '../../i18n/partOfSpeech';
import { useChrome } from '../../hooks/useChrome';
import type { VocabWord } from '../../data/types';
import { MotifName } from '../../kilim/motifs';
import { Palette } from '../../kilim/palettes';
import Motif from '../kilim/Motif';
import Txt from '../ui/Txt';
import Word from '../ui/Word';

interface Props {
  word: VocabWord;
  /** front asks, back answers. */
  side: 'front' | 'back';
  /** Ask with the meaning and answer with the Kurdish. */
  reversed: boolean;
  /** The figure of the word's theme. */
  motif: MotifName;
  dyes: Palette;
}

/** One face of a word card. Plain on purpose: the word is the only thing to look at. */
function Card({ word, side, reversed, motif, dyes }: Props) {
  const c = useColors();
  const { t, lang } = useLang();
  const chrome = useChrome();
  const front = side === 'front';
  const showsKurdish = front !== reversed;
  const gender = word.gender && [word.gender === 'm' ? chrome.genderM : chrome.genderF, word.gender === 'm' ? t.cards.masculine : t.cards.feminine].filter(Boolean).join(' · ');
  const example = vocabExample(word, lang);

  return (
    <View style={[s.card, { backgroundColor: c.raised, borderColor: c.line }]}>
      {front && <View style={s.emblem}><Motif name={motif} palette={dyes} width={72} /></View>}
      <View style={s.middle}>
        {showsKurdish ? (
          <>
            <Word center>{word.wordKu}</Word>
            {gender ? <Txt color={c.ink2} center style={s.under}>{gender}</Txt> : null}
          </>
        ) : (
          <>
            {!front && <Txt v="lead" color={c.ink2} center>{word.wordKu}</Txt>}
            <Txt v="lead" center style={s.meaning}>{vocabGloss(word, lang)}</Txt>
            <Txt color={c.ink2} center style={s.under}>{partOfSpeechLabel(word.partOfSpeech, lang, word.gender)}</Txt>
          </>
        )}
        {!front && word.exampleKu ? (
          <View style={[s.example, { borderTopColor: c.line }]}>
            <Txt v="strong" center>{word.exampleKu}</Txt>
            {example ? <Txt color={c.ink2} center>{example}</Txt> : null}
          </View>
        ) : null}
      </View>
    </View>
  );
}
export default React.memo(Card);

const s = StyleSheet.create({
  card: { flex: 1, borderWidth: 1.5 },
  emblem: { position: 'absolute', top: 32, left: 0, right: 0, alignItems: 'center' },
  middle: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, paddingVertical: 16 },
  meaning: { fontSize: 28, lineHeight: 38, marginTop: 6 },
  under: { marginTop: 6 },
  example: { borderTopWidth: 1.5, marginTop: 24, paddingTop: 18, gap: 2, alignSelf: 'stretch' },
});
