import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GUTTER, MAX_WIDTH } from '../../theme';
import { useColors } from '../../theme/themeContext';
import { useLang } from '../../i18n/LanguageProvider';
import { lessonTitle } from '../../i18n/content';
import type { Lesson } from '../../data/types';
import type { TeachCard } from '../../data/exercises';
import Btn from '../ui/Btn';
import Ku, { sentence } from '../ui/Ku';
import TopBar from '../ui/TopBar';
import Txt from '../ui/Txt';

/** The words of a lesson, laid out to be read once before they are asked for. */
export default function TeachCards({ lesson, cards, onExit, onStart }: { lesson: Lesson; cards: TeachCard[]; onExit: () => void; onStart: () => void }) {
  const c = useColors();
  const { t, lang } = useLang();
  const insets = useSafeAreaInsets();
  return (
    <View style={[s.page, { backgroundColor: c.wall }]}>
      <TopBar onExit={onExit} />
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <Ku max="title" accessibilityRole="header">{sentence(lesson.titleKu)}</Ku>
        <Txt v="strong" style={s.title}>{lessonTitle(lesson, lang)}</Txt>
        <Txt color={c.ink2} style={s.intro}>{`${t.lesson.newWords}. ${t.lesson.newWordsSub}`}</Txt>
        {cards.map((card, i) => (
          <View key={`${card.ku}-${i}`} style={[s.row, { borderTopColor: c.line }]} accessible accessibilityLabel={`${card.ku}: ${card.en}`}>
            <Txt v="lead">{card.ku}</Txt>
            <Txt color={c.ink2}>{card.en}</Txt>
          </View>
        ))}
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
  intro: { marginTop: 4, marginBottom: 20 },
  row: { borderTopWidth: 1, paddingTop: 12, paddingBottom: 14 },
  foot: { paddingHorizontal: GUTTER, paddingTop: 10, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
});
