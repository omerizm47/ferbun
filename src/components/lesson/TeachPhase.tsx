import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { SPACING, RADIUS, FONT_SIZE, SHADOWS, TYPOGRAPHY, ThemeColors } from '../../theme';
import { useColors } from '../../theme/ThemeProvider';
import { useTrackContent } from '../../hooks/useTrackContent';
import { useT } from '../../i18n/LanguageProvider';
import { UiStrings } from '../../i18n/types';
import Button from '../ui/Button';
import { fitWords } from '../flashcards/textFit';
import ListenButton, { LISTEN_SIZE } from '../vocab/ListenButton';
import LessonHeader from './LessonHeader';
import type { LessonCard } from './path';

interface Props {
  title: string;
  cards: LessonCard[];
  /**
   * A review lesson or a replay, which asks what was learned before. Words the
   * learner has not met are still taught first; the others would give the
   * answers away, so they stay hidden until asked for.
   */
  recall: boolean;
  onStart: () => void;
  onClose: () => void;
  topInset: number;
  bottomInset: number;
}

const WORD_SIZE = 24;

/** What a screen reader says for a card: the word with its meaning, then the small print. */
const spokenCard = (card: LessonCard, tagged: boolean, t: UiStrings): string =>
  [
    `${card.ku}, ${card.en}`,
    card.note,
    tagged && t.lesson.seenBefore,
    card.awaitingReview && t.vocab.awaitingReview,
  ].filter(Boolean).join('. ');

/** The words of a lesson, before its exercises. */
export default function TeachPhase({ title, cards, recall, onStart, onClose, topInset, bottomInset }: Props) {
  const c = useColors();
  const t = useT();
  const styles = useMemo(() => makeStyles(c), [c]);
  const [revealed, setRevealed] = useState(false);
  const { getRecording } = useTrackContent();
  const { width, fontScale } = useWindowDimensions();
  const cardRoom = width - 4 * SPACING.lg - 2;

  const fresh = recall ? cards.filter((card) => card.headword && !card.seen) : cards;
  const held = recall ? cards.filter((card) => !fresh.includes(card)) : [];
  // "Seen before" tells two kinds of card apart. In a recall lesson the headings do that.
  const tagSeen = !recall && cards.some((card) => card.seen);

  const renderCard = (card: LessonCard, i: number) => {
    const tagged = tagSeen && card.seen;
    const recorded = card.vocabId !== undefined && getRecording(card.vocabId) !== undefined;
    const wordRoom = cardRoom - (recorded ? LISTEN_SIZE + SPACING.sm : 0);
    return (
      <Animated.View key={`${card.ku}-${i}`} entering={FadeIn.delay(Math.min(i, 8) * 50).duration(260)}>
        <View style={styles.card}>
          <View style={styles.text} accessible accessibilityLabel={spokenCard(card, tagged, t)}>
            <View style={styles.words}>
              <Text style={[styles.ku, { fontSize: fitWords(card.ku, WORD_SIZE, wordRoom, fontScale) }]}>{card.ku}</Text>
              {card.arab ? <Text style={styles.arab}>{card.arab}</Text> : null}
            </View>
            <View style={styles.divider} />
            <Text style={styles.gloss}>{card.en}</Text>
            {card.note ? <Text style={styles.note}>{card.note}</Text> : null}
            {tagged || card.awaitingReview ? (
              <View style={styles.tags}>
                {tagged ? <Text style={styles.tag}>{t.lesson.seenBefore}</Text> : null}
                {card.awaitingReview ? <Text style={styles.awaiting}>{t.vocab.awaitingReview}</Text> : null}
              </View>
            ) : null}
          </View>
          {card.vocabId ? <ListenButton wordId={card.vocabId} word={card.ku} /> : null}
        </View>
      </Animated.View>
    );
  };

  return (
    <View style={[styles.container, { paddingTop: topInset }]}>
      <LessonHeader onClose={onClose} closeLabel={t.lesson.closeIntroA11y}>
        <Text style={styles.headerTitle} maxFontSizeMultiplier={1.5} accessibilityRole="header">{title}</Text>
        {/* As wide as the close button, so the title stays in the middle. */}
        <View style={styles.headerEnd} />
      </LessonHeader>

      <ScrollView style={styles.fill} contentContainerStyle={styles.scroll}>
        {recall ? (
          <>
            <Text style={styles.kicker}>{t.review.kicker}</Text>
            <Text style={styles.title} accessibilityRole="header">{t.lesson.recallTitle}</Text>
            <Text style={styles.sub}>{t.lesson.recallSub}</Text>
            {fresh.length > 0 ? (
              <>
                <Text style={[styles.kicker, styles.section]} accessibilityRole="header">{t.lesson.newWords}</Text>
                {fresh.map(renderCard)}
              </>
            ) : null}
            {held.length > 0 && !revealed ? (
              <Button label={t.lesson.showWords} variant="secondary" icon="eye-outline" onPress={() => setRevealed(true)} style={styles.reveal} />
            ) : null}
            {held.length > 0 && revealed ? (
              <>
                <Text style={[styles.kicker, styles.section]} accessibilityRole="header">{t.lesson.lessonWords}</Text>
                {held.map(renderCard)}
              </>
            ) : null}
          </>
        ) : (
          <>
            <Text style={styles.kicker}>{tagSeen ? t.lesson.lessonWords : t.lesson.newWords}</Text>
            <Text style={styles.title} accessibilityRole="header">{t.lesson.learnFirst}</Text>
            <Text style={styles.sub}>{t.lesson.learnFirstSub}</Text>
            {fresh.map(renderCard)}
          </>
        )}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: bottomInset + SPACING.md }]}>
        <Button label={t.lesson.startPractice} icon="arrow-forward" iconPosition="right" onPress={onStart} />
      </View>
    </View>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.cream[50] },
  fill: { flex: 1 },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: FONT_SIZE.lg, fontWeight: '700', color: c.midnight[800] },
  headerEnd: { width: 44 },
  scroll: { paddingHorizontal: SPACING.lg, paddingTop: SPACING.md, paddingBottom: SPACING.lg },
  kicker: { ...TYPOGRAPHY.kicker, color: c.fireText },
  title: { fontSize: FONT_SIZE.xxl, fontWeight: '800', color: c.midnight[800], letterSpacing: -0.5, marginTop: 2 },
  sub: { fontSize: FONT_SIZE.sm, color: c.gray[500], marginTop: 4, marginBottom: SPACING.lg, lineHeight: 20 },
  section: { marginBottom: SPACING.sm },
  reveal: { marginTop: SPACING.sm },
  card: {
    flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.sm,
    backgroundColor: c.white, borderRadius: RADIUS.lg, padding: SPACING.lg, marginBottom: SPACING.sm,
    borderWidth: 1, borderColor: c.gray[100], ...SHADOWS.sm,
  },
  text: { flex: 1 },
  words: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: SPACING.md },
  ku: { fontWeight: '800', color: c.fireText, flexShrink: 1 },
  arab: { fontSize: WORD_SIZE, fontWeight: '600', color: c.gray[600], writingDirection: 'rtl', flexShrink: 1 },
  divider: { width: 28, height: 2, backgroundColor: c.gray[200], borderRadius: 1, marginVertical: SPACING.sm },
  gloss: { fontSize: FONT_SIZE.md, fontWeight: '500', color: c.gray[700] },
  note: { fontSize: FONT_SIZE.sm, color: c.gray[600], marginTop: SPACING.sm, lineHeight: 20 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: SPACING.sm, marginTop: SPACING.sm },
  tag: {
    fontSize: FONT_SIZE.xs, fontWeight: '600', color: c.gray[600], backgroundColor: c.gray[100],
    paddingHorizontal: SPACING.sm, paddingVertical: 2, borderRadius: RADIUS.sm, overflow: 'hidden',
  },
  awaiting: { fontSize: FONT_SIZE.xs, fontWeight: '700', color: c.warningText, paddingVertical: 2 },
  footer: { paddingHorizontal: SPACING.lg, paddingTop: SPACING.sm },
});
