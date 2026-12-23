import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SPACING, RADIUS, FONT_SIZE, SHADOWS, ThemeColors } from '../../theme';
import { useColors } from '../../theme/ThemeProvider';
import { useTightText } from '../../theme/useTightText';
import { useLang } from '../../i18n/LanguageProvider';
import { vocabGloss } from '../../i18n/content';
import SwipeCard from '../flashcards/SwipeCard';
import { LARGE_TEXT, fitWords, pairLayout, unbroken } from '../flashcards/textFit';
import AnimatedProgressBar from '../ui/AnimatedProgressBar';
import Button from '../ui/Button';
import { Round, START_SECONDS, UNTIMED_CARDS } from './round';

/** From here on the clock is shown in red. */
const LOW_SECONDS = 5;
/** A combo is worth a mention from here on. */
const COMBO_SHOWN = 3;
/** The pair is large already, so it follows the learner's text size only this far. */
const WORD_SCALE_LIMIT = 1.5;
const MEANING_SCALE_LIMIT = 1.7;
const GAP = 12;
const ICON = 24;

interface Props {
  round: Round;
  /** Reserves the current card for one answer; see SwipeCard. */
  claim: () => boolean;
  onAnswer: (saysCorrect: boolean) => void;
  /** On from the correction or the pause. */
  onNext: () => void;
}

/** A round in progress: the card with its two buttons, or what stands in their place after a mistake or a pause. */
export default function PlayPanel({ round, claim, onAnswer, onNext }: Props) {
  const c = useColors();
  const { t, lang } = useLang();
  const s = useMemo(() => makeStyles(c), [c]);
  const { width, fontScale } = useWindowDimensions();
  const tight = useTightText();
  const { card, phase, timed, left } = round;
  // The clock runs while the card is read, so with large text everything around
  // the pair gives way to it: nobody has the time to scroll.
  const large = fontScale > LARGE_TEXT;
  const inner = width - 2 * SPACING.md;
  // The arrow stays with its word.
  const wrongLabel = unbroken(t.marathon.swipeWrong);
  const correctLabel = unbroken(t.marathon.swipeCorrect);
  const layout = pairLayout([wrongLabel, correctLabel], FONT_SIZE.md * fontScale, (inner - GAP) / 2 - 2 * SPACING.sm, ICON + SPACING.sm);
  const stacked = layout === 'stacked';
  const room = inner - 2 * (large ? SPACING.md : SPACING.lg) - 2;
  const sized = (text: string, max: number, limit: number) => ({ fontSize: fitWords(text, max, room, Math.min(fontScale, limit)) });
  const content = [s.cardContent, large && s.cardContentLarge];
  const pair = [s.pair, large && s.pairLarge];
  const combo = round.combo >= COMBO_SHOWN ? t.marathon.combo(round.combo) : undefined;
  const gloss = vocabGloss(card.word, lang);
  const low = timed && left <= LOW_SECONDS;
  const cardNumber = `${Math.min(UNTIMED_CARDS, UNTIMED_CARDS - left + (phase === 'asking' ? 1 : 0))} / ${UNTIMED_CARDS}`;

  return (
    <View style={s.fill}>
      <View style={s.scoreRow}>
        <View style={s.box} accessible accessibilityLabel={[`${t.marathon.yourScore}: ${round.right}`, tight && combo].filter(Boolean).join('. ')}>
          <Text style={s.boxLabel} maxFontSizeMultiplier={1.6}>{t.marathon.score}</Text>
          <View style={s.scoreLine}>
            <Text style={s.boxValue} maxFontSizeMultiplier={1.6}>{round.right}</Text>
            {/* A chip of its own would push the clock into a second row and take the room from the card. */}
            {tight && combo ? <Text style={s.comboInBox} maxFontSizeMultiplier={1.3}>{combo}</Text> : null}
          </View>
        </View>
        {!tight && combo ? (
          <View style={s.combo}>
            <Ionicons name="flame" size={14} color={c.onAccent} />
            <Text style={s.comboText} maxFontSizeMultiplier={1.6}>{combo}</Text>
          </View>
        ) : null}
        {timed ? (
          <View style={s.box} accessible accessibilityLabel={`${t.marathon.time}: ${t.marathon.secondsLeft(left)}`}>
            <Text style={s.boxLabel} maxFontSizeMultiplier={1.6}>{t.marathon.time}</Text>
            <Text style={[s.boxValue, low && s.low]} maxFontSizeMultiplier={1.6}>{t.marathon.secondsLeft(left)}</Text>
          </View>
        ) : (
          <Text style={s.boxValue} maxFontSizeMultiplier={1.6} accessibilityElementsHidden importantForAccessibility="no">{cardNumber}</Text>
        )}
      </View>
      {timed ? (
        // The box above says the same in numbers.
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <AnimatedProgressBar progress={left / START_SECONDS} height={6} fillColor={low ? c.error : c.success} />
        </View>
      ) : (
        <AnimatedProgressBar progress={(UNTIMED_CARDS - left) / UNTIMED_CARDS} height={6} fillColor={c.success} valueText={cardNumber} />
      )}

      {phase === 'asking' ? (
        <>
          <View style={[s.cardArea, large && s.cardAreaLarge]}>
            <SwipeCard
              key={round.asked}
              style={s.card}
              leftLabel={t.marathon.wrong}
              rightLabel={t.marathon.correct}
              claim={claim}
              onSwiped={(direction) => onAnswer(direction === 'right')}
            >
              <ScrollView style={s.cardScroll} contentContainerStyle={content} alwaysBounceVertical={false}>
                <View style={pair} accessible accessibilityLabel={`${card.word.wordKu}. ${card.candidateMeaning}`}>
                  <Text style={[s.taught, sized(card.word.wordKu, 32, WORD_SCALE_LIMIT)]} maxFontSizeMultiplier={WORD_SCALE_LIMIT}>
                    {card.word.wordKu}
                  </Text>
                  <View style={s.divider} />
                  <Text style={[s.meaning, sized(card.candidateMeaning, FONT_SIZE.xl, MEANING_SCALE_LIMIT)]} maxFontSizeMultiplier={MEANING_SCALE_LIMIT}>
                    {card.candidateMeaning}
                  </Text>
                </View>
              </ScrollView>
            </SwipeCard>
          </View>
          {/* In the order of the two swipes. */}
          <View style={[s.answers, stacked && s.stacked]}>
            {([false, true] as const).map((says) => (
              <TouchableOpacity
                key={String(says)}
                style={[s.answer, !stacked && s.half, { backgroundColor: says ? c.success : c.error }]}
                onPress={() => { if (claim()) onAnswer(says); }}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel={says ? t.marathon.correctA11y : t.marathon.wrongA11y}
              >
                {layout === 'labels' ? null : <Ionicons name={says ? 'checkmark-circle' : 'close-circle'} size={ICON} color={c.onAccent} />}
                <Text style={s.answerText}>{says ? correctLabel : wrongLabel}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </>
      ) : phase === 'correcting' ? (
        <>
          <View style={[s.cardArea, large && s.cardAreaLarge]}>
            <ScrollView style={[s.card, s.correction]} contentContainerStyle={content} alwaysBounceVertical={false}>
              {large ? null : (
                <View style={s.verdict}>
                  <Ionicons name="close-circle" size={24} color={c.error} />
                  <Text style={s.verdictText}>{t.feedback.wrong}</Text>
                </View>
              )}
              <Text style={s.caption} maxFontSizeMultiplier={1.5}>{t.marathon.rightPair}</Text>
              <View style={pair} accessible accessibilityLabel={`${card.word.wordKu}: ${gloss}`}>
                <Text style={[s.taught, sized(card.word.wordKu, 32, WORD_SCALE_LIMIT)]} maxFontSizeMultiplier={WORD_SCALE_LIMIT}>
                  {card.word.wordKu}
                </Text>
                <View style={s.divider} />
                <Text style={[s.meaning, s.rightMeaning, sized(gloss, FONT_SIZE.xl, MEANING_SCALE_LIMIT)]} maxFontSizeMultiplier={MEANING_SCALE_LIMIT}>
                  {gloss}
                </Text>
              </View>
            </ScrollView>
          </View>
          <View style={[s.answers, s.stacked]}>
            <Button label={t.common.next} icon="arrow-forward" iconPosition="right" onPress={onNext} />
          </View>
        </>
      ) : (
        <>
          {/* The card is away: a pause would otherwise be time to think. */}
          <ScrollView contentContainerStyle={content} style={s.fill} alwaysBounceVertical={false}>
            <Ionicons name="pause-circle" size={64} color={c.fire[600]} />
            <Text style={[s.pausedTitle, sized(t.marathon.paused, FONT_SIZE.xl, fontScale)]} accessibilityRole="header">{t.marathon.paused}</Text>
            <Text style={s.caption}>{t.marathon.pausedMessage}</Text>
          </ScrollView>
          <View style={[s.answers, s.stacked]}>
            <Button label={t.marathon.resume} icon="play" onPress={onNext} />
          </View>
        </>
      )}
    </View>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  fill: { flex: 1 },
  scoreRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: SPACING.sm, marginBottom: SPACING.sm },
  box: { backgroundColor: c.white, borderWidth: 1, borderColor: c.gray[100], paddingHorizontal: SPACING.md, paddingVertical: 6, borderRadius: RADIUS.md, alignItems: 'center', minWidth: 70 },
  boxLabel: { fontSize: 11, fontWeight: '800', color: c.gray[500] },
  boxValue: { fontSize: FONT_SIZE.lg, fontWeight: '800', color: c.midnight[800] },
  low: { color: c.error },
  scoreLine: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  comboInBox: { fontSize: FONT_SIZE.xs, fontWeight: '800', color: c.fireText },
  combo: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: c.fireSolid, paddingHorizontal: 10, paddingVertical: 6, borderRadius: RADIUS.full },
  comboText: { fontSize: FONT_SIZE.xs, fontWeight: '800', color: c.onAccent },
  cardArea: { flex: 1, justifyContent: 'center', paddingVertical: SPACING.md },
  cardAreaLarge: { paddingVertical: SPACING.sm },
  card: { flex: 1, maxHeight: 380, backgroundColor: c.white, borderRadius: RADIUS.xl, borderWidth: 1, borderColor: c.gray[100], ...SHADOWS.md },
  correction: { borderColor: c.errorBorder, borderWidth: 2 },
  cardScroll: { flex: 1 },
  cardContent: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: SPACING.lg, gap: SPACING.md },
  cardContentLarge: { padding: SPACING.md, gap: SPACING.sm },
  pair: { alignItems: 'center', gap: SPACING.md, alignSelf: 'stretch' },
  pairLarge: { gap: SPACING.sm },
  taught: { fontSize: 32, fontWeight: '800', color: c.midnight[800], textAlign: 'center', letterSpacing: -0.5 },
  divider: { width: 48, height: 2, backgroundColor: c.fire[200], borderRadius: 1 },
  meaning: { fontSize: FONT_SIZE.xl, fontWeight: '600', color: c.gray[600], textAlign: 'center' },
  rightMeaning: { color: c.successText },
  verdict: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  verdictText: { fontSize: FONT_SIZE.lg, fontWeight: '800', color: c.error, flexShrink: 1 },
  caption: { fontSize: FONT_SIZE.md, color: c.gray[600], textAlign: 'center' },
  pausedTitle: { fontSize: FONT_SIZE.xl, fontWeight: '800', color: c.midnight[800], textAlign: 'center' },
  answers: { flexDirection: 'row', gap: GAP },
  stacked: { flexDirection: 'column', gap: SPACING.sm },
  answer: { minHeight: 64, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACING.sm, borderRadius: RADIUS.lg, paddingHorizontal: SPACING.sm, paddingVertical: SPACING.sm, ...SHADOWS.sm },
  half: { flex: 1 },
  answerText: { fontSize: FONT_SIZE.md, fontWeight: '800', color: c.onAccent, flexShrink: 1, textAlign: 'center' },
});
