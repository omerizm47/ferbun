import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GUTTER, MAX_WIDTH } from '../../theme';
import { useColors } from '../../theme/themeContext';
import { useLang } from '../../i18n/LanguageProvider';
import { lessonTitle } from '../../i18n/content';
import type { Lesson } from '../../data/types';
import Btn from '../ui/Btn';
import Ku, { sentence } from '../ui/Ku';
import TopBar from '../ui/TopBar';
import Txt from '../ui/Txt';
import ListenButton from '../vocab/ListenButton';
import type { LessonCard } from './path';

interface Props {
  lesson: Lesson;
  cards: LessonCard[];
  /**
   * A review lesson, or one done before: it asks what was learned already. Words
   * the learner has not met are still shown; the others would give the answers
   * away, so they stay hidden until asked for.
   */
  recall: boolean;
  onExit: () => void;
  onStart: () => void;
}

/** The words of a lesson, laid out to be read once before they are asked for. */
export default function TeachCards({ lesson, cards, recall, onExit, onStart }: Props) {
  const c = useColors();
  const { t, lang } = useLang();
  const insets = useSafeAreaInsets();
  const [revealed, setRevealed] = useState(false);
  const fresh = recall ? cards.filter((card) => card.headword && !card.seen) : cards;
  const held = recall ? cards.filter((card) => !fresh.includes(card)) : [];
  // Only worth saying where it tells two kinds of word apart.
  const markSeen = !recall && cards.some((card) => card.seen) && cards.some((card) => !card.seen);
  const heading = !recall && cards.some((card) => card.seen) ? t.lesson.lessonWords : t.lesson.newWords;

  const row = (card: LessonCard, i: number) => {
    const marks = [markSeen && card.seen && t.lesson.seen, card.awaitingReview && t.words.unconfirmed].filter(Boolean).join(' · ');
    return (
      <View key={`${card.ku}-${i}`} style={[s.row, { borderTopColor: c.line }]}>
        <View style={s.text} accessible accessibilityLabel={[`${card.ku}: ${card.en}`, card.note, marks].filter(Boolean).join('. ')}>
          <View style={s.word}>
            <Txt v="lead" style={s.shrink}>{card.ku}</Txt>
            {card.arab ? <Txt v="lead" color={c.ink2} style={s.arab}>{card.arab}</Txt> : null}
          </View>
          <Txt color={c.ink2}>{card.en}</Txt>
          {card.note ? <Txt v="small" color={c.ink2} style={s.note}>{card.note}</Txt> : null}
          {marks ? <Txt v="small" color={c.ink2} style={s.note}>{marks}</Txt> : null}
        </View>
        {card.vocabId ? <ListenButton wordId={card.vocabId} word={card.ku} style={s.listen} /> : null}
      </View>
    );
  };

  return (
    <View style={[s.page, { backgroundColor: c.wall }]}>
      <TopBar onExit={onExit} />
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <Ku max="title" accessibilityRole="header">{sentence(lesson.titleKu)}</Ku>
        <Txt v="strong" style={s.title}>{lessonTitle(lesson, lang)}</Txt>
        {recall ? (
          <>
            <Txt v="lead" style={s.ask}>{t.lesson.recallTitle}</Txt>
            <Txt color={c.ink2} style={s.intro}>{t.lesson.recallSub}</Txt>
            {fresh.length > 0 && <Txt v="strong" style={s.heading}>{t.lesson.newWords}</Txt>}
            {fresh.map(row)}
            {held.length > 0 && (revealed
              ? <><Txt v="strong" style={s.heading}>{t.lesson.lessonWords}</Txt>{held.map(row)}</>
              : <Btn label={t.lesson.showWords} kind="outline" onPress={() => setRevealed(true)} style={s.show} />)}
          </>
        ) : (
          <>
            <Txt color={c.ink2} style={s.intro}>{`${heading}. ${t.lesson.newWordsSub}`}</Txt>
            {fresh.map(row)}
          </>
        )}
      </ScrollView>
      <View style={[s.foot, { paddingBottom: insets.bottom + 14 }]}>
        <Btn label={t.lesson.practice} onPress={onStart} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1 },
  content: { paddingHorizontal: GUTTER, paddingBottom: 24, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  title: { marginTop: 2 },
  ask: { marginTop: 28 },
  intro: { marginTop: 4, marginBottom: 20 },
  heading: { marginTop: 8, marginBottom: 10 },
  show: { marginTop: 8 },
  row: { flexDirection: 'row', gap: 8, borderTopWidth: 1, paddingTop: 12, paddingBottom: 14 },
  text: { flex: 1 },
  /** In line with the word, and its drawing with the edge of the page. */
  listen: { marginTop: -8, marginRight: -10 },
  word: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', columnGap: 16 },
  shrink: { flexShrink: 1 },
  arab: { fontSize: 24, lineHeight: 36 },
  note: { marginTop: 4 },
  foot: { paddingHorizontal: GUTTER, paddingTop: 10, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
});
