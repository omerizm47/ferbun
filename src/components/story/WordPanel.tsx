import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SPACING, RADIUS, FONT_SIZE, ThemeColors } from '../../theme';
import { useColors } from '../../theme/ThemeProvider';
import { useLang } from '../../i18n/LanguageProvider';
import { storyWordGloss, vocabGloss } from '../../i18n/content';
import { partOfSpeechLabel } from '../../i18n/partOfSpeech';
import { StorySentence, StoryWord, sentenceTranslation } from '../../data/stories';
import { spokenPair } from '../../data/chrome';
import { VocabWord } from '../../data/types';
import { useProgressStore } from '../../stores/progressStore';
import { announce } from '../../hooks/useAnnounce';
import { haptics } from '../../utils/haptics';
import Button from '../ui/Button';
import ListenButton from '../vocab/ListenButton';
import { bare } from './storyWords';

interface Props {
  word: StoryWord;
  sentence?: StorySentence;
  /** The vocabulary entry the word belongs to, when that is certain. Without one there is nothing to save. */
  entry?: VocabWord;
  bottomInset: number;
  onClose: () => void;
}

/**
 * What a tapped word means, and what its sentence says. It takes its room at the
 * bottom of the screen instead of lying over the text, so the next word is one
 * tap away. With large text its contents scroll and the button stays in reach.
 */
export default function WordPanel({ word, sentence, entry, bottomInset, onClose }: Props) {
  const c = useColors();
  const { t, lang } = useLang();
  const { height } = useWindowDimensions();
  const s = useMemo(() => makeStyles(c), [c]);
  const inDeck = useProgressStore((st) => !!entry && !!st.vocabMastery[entry.id]);
  const addWordToDeck = useProgressStore((st) => st.addWordToDeck);
  const [justAdded, setJustAdded] = useState(false);

  const ku = bare(word.ku);
  const gloss = bare(storyWordGloss(word, lang));
  const translation = sentence && sentenceTranslation(sentence, lang);
  // The dictionary form is news only where the text has another one.
  const headword = entry && entry.wordKu.toLowerCase() !== ku.toLowerCase() ? entry : undefined;
  const details = entry && [
    headword?.wordKu,
    headword && vocabGloss(headword, lang),
    partOfSpeechLabel(entry.partOfSpeech, lang, entry.gender),
  ].filter(Boolean);

  const add = () => {
    if (!entry || !addWordToDeck(entry.id)) return;
    setJustAdded(true);
    haptics.success();
    announce(t.story.wordAdded);
  };

  return (
    <View
      style={[s.panel, { maxHeight: height * 0.45, paddingBottom: bottomInset + SPACING.md }]}
      onAccessibilityEscape={onClose}
    >
      <ScrollView style={s.scroll} contentContainerStyle={s.scrollContent} alwaysBounceVertical={false}>
        <View style={s.head}>
          <View
            style={s.headText}
            accessible
            accessibilityRole="header"
            accessibilityLabel={[spokenPair(ku, gloss), ...(details ?? [])].join('. ')}
          >
            <Text style={s.ku} maxFontSizeMultiplier={1.6}>{ku}</Text>
            <Text style={s.gloss}>{gloss}</Text>
            {details ? <Text style={s.details}>{details.join(' · ')}</Text> : null}
          </View>
          {/* The recording says the dictionary form, so it goes only with that form. */}
          {entry && !headword ? <ListenButton wordId={entry.id} word={ku} /> : null}
        </View>
        {sentence ? (
          <View
            style={s.sentence}
            accessible
            accessibilityLabel={[sentence.text, translation].filter(Boolean).join('. ')}
          >
            <Text style={s.sentenceKu}>
              {sentence.words.map((w, i) => (
                <React.Fragment key={i}>
                  {i > 0 ? ' ' : ''}
                  {w === word ? <Text style={s.sentenceWord}>{w.ku}</Text> : w.ku}
                </React.Fragment>
              ))}
            </Text>
            {translation ? <Text style={s.translation}>{translation}</Text> : null}
          </View>
        ) : null}
      </ScrollView>

      {entry ? (
        <View style={s.action}>
          {inDeck ? (
            <View style={s.inDeck} accessible accessibilityLabel={justAdded ? t.story.wordAdded : t.story.wordInDeck}>
              <Ionicons name="checkmark-circle" size={20} color={c.successText} />
              <Text style={s.inDeckText}>{justAdded ? t.story.wordAdded : t.story.wordInDeck}</Text>
            </View>
          ) : (
            <Button label={t.story.addWord} icon="add" onPress={add} haptic={false} />
          )}
        </View>
      ) : null}

      {/* Last in the reading order, first in reach of the thumb. */}
      <Pressable onPress={onClose} style={s.close} accessibilityRole="button" accessibilityLabel={t.common.close}>
        <Ionicons name="close" size={22} color={c.gray[600]} />
      </Pressable>
    </View>
  );
}

const CLOSE_SIZE = 44;

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  panel: {
    backgroundColor: c.white, borderTopLeftRadius: RADIUS.xl, borderTopRightRadius: RADIUS.xl, borderTopWidth: 1, borderColor: c.fireSoftBorder,
    paddingTop: SPACING.md, paddingHorizontal: SPACING.lg,
    shadowColor: c.black, shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.1, shadowRadius: 12, elevation: 10,
  },
  scroll: { flexGrow: 0 },
  // The close button floats in the corner; nothing may scroll underneath it.
  scrollContent: { paddingRight: CLOSE_SIZE - SPACING.sm },
  close: { position: 'absolute', top: SPACING.sm, right: SPACING.sm, width: CLOSE_SIZE, height: CLOSE_SIZE, justifyContent: 'center', alignItems: 'center' },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.sm },
  headText: { flex: 1 },
  ku: { fontSize: FONT_SIZE.xl, fontWeight: '800', color: c.fireText },
  gloss: { fontSize: FONT_SIZE.md, fontWeight: '600', color: c.midnight[800], marginTop: 2 },
  details: { fontSize: FONT_SIZE.xs, color: c.gray[500], marginTop: 2 },
  sentence: { marginTop: SPACING.sm, paddingTop: SPACING.sm, borderTopWidth: 1, borderTopColor: c.gray[100] },
  sentenceKu: { fontSize: FONT_SIZE.md, lineHeight: 23, color: c.midnight[800] },
  sentenceWord: { fontWeight: '800', color: c.highlightText, backgroundColor: c.highlightBg },
  translation: { fontSize: FONT_SIZE.sm, lineHeight: 20, color: c.gray[600], marginTop: 2 },
  action: { marginTop: SPACING.md },
  inDeck: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACING.sm, minHeight: CLOSE_SIZE },
  inDeckText: { fontSize: FONT_SIZE.sm, fontWeight: '700', color: c.successText, flexShrink: 1 },
});
