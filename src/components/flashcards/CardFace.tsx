import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { VocabWord } from '../../data/types';
import { SPACING, RADIUS, FONT_SIZE, SHADOWS, ThemeColors } from '../../theme';
import { useColors } from '../../theme/ThemeProvider';
import { legibleOn } from '../../theme/contrast';
import { useChrome } from '../../hooks/useChrome';
import { useTrackContent } from '../../hooks/useTrackContent';
import { useT } from '../../i18n/LanguageProvider';
import type { UiStrings } from '../../i18n/types';
import { KurdishSun, KilimDiamond } from '../ui/KurdishDecorations';
import UpperText from '../ui/UpperText';
import { LISTEN_SIZE } from '../vocab/ListenButton';
import type { WordFacts } from '../vocab/useWordFacts';
import { LARGE_TEXT, fitWords } from './textFit';

/** Which half of the pair a face asks with or answers with. */
export type CardSide = 'taught' | 'meaning';

interface Props {
  word: VocabWord;
  facts: WordFacts;
  side: CardSide;
  /** The answer face carries everything there is to know; the asking face only what makes the question fair. */
  isAnswer: boolean;
  /** Theme colour, as '#RRGGBB'. */
  accent: string;
}

/** The card is as wide as the screen leaves it, up to this. */
export const MAX_CARD_WIDTH = 480;
/** How far the listen button on the card stands from its top right corner. */
export const LISTEN_INSET = SPACING.md;
/** The word is large already, so it follows the learner's text size only this far. */
const WORD_SCALE_LIMIT = 1.3;

export default function CardFace({ word, facts, side, isAnswer, accent }: Props) {
  const c = useColors();
  const t = useT();
  const chrome = useChrome();
  const s = useMemo(() => makeStyles(c), [c]);
  const taught = side === 'taught';
  const tone = taught ? accent : c.kurdish[500];
  const label = { color: legibleOn(tone, c.white) };
  const text = taught ? word.wordKu : facts.gloss;
  const { width, fontScale } = useWindowDimensions();
  const room = Math.min(MAX_CARD_WIDTH, width - 2 * SPACING.lg) - 2 * SPACING.lg - 2;
  const fontSize = fitWords(text, taught ? 40 : 32, room, Math.min(fontScale, WORD_SCALE_LIMIT));
  // With large text only the first lines are in view, and on the answer face
  // these have to be the answer, not its label and the word that was asked.
  const answerFirst = isAnswer && fontScale > LARGE_TEXT;
  // At the usual size the text stands clear of the listen button in the corner.
  // Larger text can fill the card, and then it has to begin below the button.
  const recorded = useTrackContent().getRecording(word.id) !== undefined;
  const belowListen = recorded && (taught || isAnswer) && fontScale > 1;
  const asked = isAnswer ? <Text style={s.asked}>{taught ? facts.gloss : word.wordKu}</Text> : null;

  return (
    <View style={s.card}>
      <View style={[s.topBar, { backgroundColor: tone }]} />
      <View style={s.sun} pointerEvents="none">
        <KurdishSun size={170} color={tone} />
      </View>
      <View style={s.corner} pointerEvents="none">
        <KilimDiamond size={26} color={tone} />
      </View>

      {/* Everything fits at normal text sizes; with large text the face scrolls. */}
      <ScrollView style={s.scroll} contentContainerStyle={[s.content, belowListen && s.belowListen]} alwaysBounceVertical={false}>
        {/* The taught label is '' on a track with no authored one: drop the row, don't leave it blank. */}
        {answerFirst ? null
          : !taught ? <UpperText style={[s.label, label]}>{t.flashcard.back}</UpperText>
          : chrome.cardTaughtLabel ? <Text style={[s.label, label]}>{chrome.cardTaughtLabel.toUpperCase()}</Text> : null}
        {answerFirst ? null : asked}
        <Text style={[taught ? s.taught : s.meaning, { fontSize }]} maxFontSizeMultiplier={WORD_SCALE_LIMIT}>
          {text}
        </Text>
        {answerFirst ? asked : null}

        {isAnswer ? (
          <>
            {facts.arabic ? <Text style={s.arabic}>{facts.arabic}</Text> : null}
            {facts.gender ? <Text style={s.badge}>{facts.gender}</Text> : null}
            <Text style={s.note}>{facts.partOfSpeech}</Text>
            {facts.sense && facts.sense !== facts.partOfSpeech ? <Text style={s.note}>{facts.sense}</Text> : null}
            {facts.also ? <Text style={s.note}>{facts.also}</Text> : null}
            {facts.example ? (
              <View style={s.example}>
                <Text style={s.exampleTaught}>{facts.example.ku}</Text>
                {facts.example.gloss ? <Text style={s.exampleGloss}>{facts.example.gloss}</Text> : null}
              </View>
            ) : null}
            {facts.awaitingReview ? <Text style={s.awaiting}>{t.vocab.awaitingReview}</Text> : null}
          </>
        ) : (
          <>
            {taught ? (
              <>
                {facts.gender ? <Text style={s.badge}>{facts.gender}</Text> : null}
                {facts.sense ? <Text style={s.note}>{facts.sense}</Text> : null}
              </>
            ) : (
              <>
                <Text style={s.note}>{facts.partOfSpeech}</Text>
                {facts.also ? <Text style={s.note}>{facts.also}</Text> : null}
                {facts.example?.gloss ? (
                  <View style={s.example}>
                    <Text style={s.exampleGloss}>{facts.example.gloss}</Text>
                  </View>
                ) : null}
              </>
            )}
            <View style={s.hint}>
              <Ionicons name="sync-outline" size={14} color={c.gray[400]} />
              <Text style={s.hintText}>{t.flashcard.tapReveal}</Text>
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

/** What a screen reader hears for a face: the same facts, and on the answer face the word with its meaning. */
export function spokenFace(word: VocabWord, facts: WordFacts, side: CardSide, isAnswer: boolean, t: UiStrings): string {
  const parts = isAnswer
    ? [
        side === 'taught' ? `${facts.gloss}: ${word.wordKu}` : `${word.wordKu}: ${facts.gloss}`,
        facts.grammar, facts.sense === facts.partOfSpeech ? undefined : facts.sense, facts.also, facts.example?.ku, facts.example?.gloss,
        facts.awaitingReview ? t.vocab.awaitingReview : undefined,
      ]
    : side === 'taught'
      ? [`${word.wordKu}. ${t.flashcard.kurdish}`, facts.gender && facts.grammar, facts.sense]
      : [`${facts.gloss}. ${t.flashcard.back}`, facts.partOfSpeech, facts.also, facts.example?.gloss];
  return parts.filter(Boolean).map((part) => String(part).replace(/[.!?]$/, '')).join('. ');
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  card: { flex: 1, backgroundColor: c.white, borderRadius: RADIUS.xl, borderWidth: 1, borderColor: c.gray[100], overflow: 'hidden', ...SHADOWS.md },
  topBar: { position: 'absolute', top: 0, left: 0, right: 0, height: 6 },
  sun: { position: 'absolute', top: '50%', marginTop: -85, alignSelf: 'center', opacity: 0.06 },
  corner: { position: 'absolute', right: 14, bottom: 14, opacity: 0.18 },
  scroll: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: SPACING.lg, paddingVertical: SPACING.lg },
  belowListen: { paddingTop: LISTEN_INSET + LISTEN_SIZE + SPACING.xs },
  label: { fontSize: FONT_SIZE.sm, fontWeight: '700', marginBottom: SPACING.sm, letterSpacing: 1.5, textAlign: 'center' },
  asked: { fontSize: FONT_SIZE.md, fontWeight: '600', color: c.gray[500], textAlign: 'center', marginBottom: 2 },
  taught: { fontWeight: '800', color: c.fireText, textAlign: 'center' },
  meaning: { fontWeight: '700', color: c.midnight[800], textAlign: 'center' },
  arabic: { fontSize: FONT_SIZE.xl, color: c.midnight[800], writingDirection: 'rtl', textAlign: 'center', marginTop: 4 },
  badge: { fontSize: FONT_SIZE.sm, color: c.gray[600], textAlign: 'center', marginTop: SPACING.md, backgroundColor: c.gray[50], paddingHorizontal: SPACING.md, paddingVertical: 4, borderRadius: RADIUS.lg, overflow: 'hidden' },
  note: { fontSize: FONT_SIZE.sm, color: c.gray[500], textAlign: 'center', marginTop: SPACING.sm },
  example: { marginTop: SPACING.md, backgroundColor: c.fireSoft, padding: SPACING.md, borderRadius: RADIUS.md, alignSelf: 'stretch' },
  exampleTaught: { fontSize: FONT_SIZE.md, fontWeight: '600', color: c.fireText, marginBottom: 4 },
  exampleGloss: { fontSize: FONT_SIZE.sm, color: c.gray[600], fontStyle: 'italic' },
  awaiting: { fontSize: FONT_SIZE.xs, fontWeight: '700', color: c.warningText, textAlign: 'center', marginTop: SPACING.md },
  hint: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: SPACING.lg },
  hintText: { fontSize: FONT_SIZE.sm, color: c.gray[400] },
});
