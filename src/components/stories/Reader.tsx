import React, { useMemo, useRef, useState } from 'react';
import { GestureResponderEvent, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FONT, GUTTER, MAX_WIDTH } from '../../theme';
import { useColors } from '../../theme/themeContext';
import { announce } from '../../hooks/useAnnounce';
import { useTrackContent } from '../../hooks/useTrackContent';
import { useLang } from '../../i18n/LanguageProvider';
import { storyTitleGloss, storyWordGloss, vocabGloss } from '../../i18n/content';
import { Story, sentenceAt, sentenceTranslation, storySentences } from '../../data/stories';
import { useProgressStore } from '../../stores/progressStore';
import { haptics } from '../../utils/haptics';
import { WordPosition, bare, vocabEntryFor } from '../story/storyWords';
import ListenButton from '../vocab/ListenButton';
import Btn from '../ui/Btn';
import Icon from '../ui/Icon';
import Ku from '../ui/Ku';
import Press from '../ui/Press';
import TopBar from '../ui/TopBar';
import Txt from '../ui/Txt';

interface Props {
  story: Story;
  /** The word that was tapped last. A text says "û" six times; only this one is meant. */
  at: WordPosition | null;
  onWord: (at: WordPosition) => void;
  /** Every meaning printed under its word, for reading without tapping. */
  glossed: boolean;
  onToggleGlosses: () => void;
  onExit: () => void;
  onQuiz: () => void;
}

/**
 * The page and, under it, a bar that always shows the last word tapped and what
 * its sentence says. Nothing covers the text and nothing has to be closed, so the
 * reading never stops. With the meanings printed on the page, the bar goes and
 * the words are only text.
 */
export default function Reader({ story, at, onWord, glossed, onToggleGlosses, onExit, onQuiz }: Props) {
  const c = useColors();
  const { t, lang } = useLang();
  const insets = useSafeAreaInsets();
  const mark = { backgroundColor: c.block, color: c.onBlock };

  // The bar grows with what it has to say, and must not swallow the line that was just tapped.
  const scroll = useRef<ScrollView>(null);
  const offset = useRef(0);
  const tapped = useRef<number | null>(null);
  const bar = useRef<View>(null);
  const keepInView = () => bar.current?.measureInWindow((_x, top) => {
    const hidden = tapped.current === null ? 0 : tapped.current + 34 - top;
    tapped.current = null;
    if (hidden > 0) scroll.current?.scrollTo({ y: offset.current + hidden, animated: true });
  });
  const pick = (e: GestureResponderEvent, position: WordPosition) => {
    tapped.current = e.nativeEvent.pageY;
    onWord(position);
  };

  const translations = useMemo(() => {
    const sentences = storySentences(story);
    return story.paragraphs.map((_, pi) => sentences.filter((x) => x.paragraph === pi).map((x) => sentenceTranslation(x, lang)).filter(Boolean).join(' '));
  }, [story, lang]);

  return (
    <View style={[s.page, { backgroundColor: c.wall }]}>
      <TopBar
        onExit={onExit}
        exit="back"
        right={(
          <Press onPress={onToggleGlosses} style={[s.toggle, { backgroundColor: c.raised, borderColor: c.line }]}>
            <Icon name="glosses" color={c.ink} size={20} />
            <Txt v="smallStrong" style={s.toggleText}>{glossed ? t.reader.hideGlosses : t.reader.showGlosses}</Txt>
          </Press>
        )}
      />
      <ScrollView
        ref={scroll}
        onScroll={(e) => { offset.current = e.nativeEvent.contentOffset.y; }}
        scrollEventThrottle={32}
        contentContainerStyle={[s.content, glossed && { paddingBottom: insets.bottom + 32 }]}
        showsVerticalScrollIndicator={false}
      >
        <Ku max="title" accessibilityRole="header">{story.title}</Ku>
        <Txt color={c.ink2} style={s.gloss}>{storyTitleGloss(story, lang)}</Txt>

        {story.paragraphs.map((paragraph, pi) => (glossed ? (
          <View key={pi} style={s.glossed}>
            <View style={s.pairs}>
              {paragraph.map((w, wi) => (
                <View key={wi} accessible accessibilityLabel={w.isPunctuation ? w.ku : `${bare(w.ku)}: ${bare(storyWordGloss(w, lang))}`}>
                  <Txt style={s.glossedWord}>{w.ku}</Txt>
                  {!w.isPunctuation && <Txt v="small" color={c.ink2}>{bare(storyWordGloss(w, lang))}</Txt>}
                </View>
              ))}
            </View>
            {translations[pi] ? <Txt style={[s.whole, { borderLeftColor: c.line }]}>{translations[pi]}</Txt> : null}
          </View>
        ) : (
          <Txt key={pi} style={s.paragraph}>
            {paragraph.map((w, wi) => (
              // The paragraph has been scaled already; left alone, these would grow a second time.
              <Text key={wi} allowFontScaling={false}>
                <Text
                  allowFontScaling={false}
                  onPress={w.isPunctuation ? undefined : (e) => pick(e, { paragraph: pi, word: wi })}
                  style={at?.paragraph === pi && at.word === wi ? mark : undefined}
                  // Of the words in a text, Android lets TalkBack reach only the links.
                  accessibilityRole={w.isPunctuation ? undefined : 'link'}
                  accessibilityLabel={w.isPunctuation ? undefined : t.reader.wordA11y(bare(w.ku))}
                >
                  {w.ku}
                </Text>
                {wi < paragraph.length - 1 ? ' ' : ''}
              </Text>
            ))}
          </Txt>
        )))}

        <Btn label={t.reader.quiz(story.comprehensionQuestions.length)} onPress={onQuiz} style={s.quiz} />
      </ScrollView>

      {/* With every meaning already on the page there is nothing left to look up. */}
      {!glossed && (
        <View ref={bar} onLayout={keepInView} style={[s.bar, { backgroundColor: c.raised, borderTopColor: c.line, paddingBottom: insets.bottom + 14 }]}>
          <View style={s.barText}>
            {at ? <Meaning key={`${at.paragraph}:${at.word}`} story={story} at={at} /> : <Txt color={c.ink2}>{t.reader.tapHint}</Txt>}
          </View>
        </View>
      )}
    </View>
  );
}

/** A tapped word: what it means, what its sentence says, and a way to keep it. */
function Meaning({ story, at }: { story: Story; at: WordPosition }) {
  const c = useColors();
  const { t, lang } = useLang();
  const { vocabulary } = useTrackContent();
  const word = story.paragraphs[at.paragraph][at.word];
  const entry = useMemo(() => vocabEntryFor(word, story, vocabulary), [word, story, vocabulary]);
  const inDeck = useProgressStore((st) => !!entry && !!st.vocabMastery[entry.id]);
  const addWordToDeck = useProgressStore((st) => st.addWordToDeck);
  const [added, setAdded] = useState(false);

  const ku = bare(word.ku), gloss = bare(storyWordGloss(word, lang));
  const sentence = sentenceAt(story, at.paragraph, at.word);
  const says = sentence && sentence.words.length > 1 ? sentenceTranslation(sentence, lang) : undefined;
  // The dictionary form is news only where the text has another one.
  const headword = entry && entry.wordKu.toLowerCase() !== ku.toLowerCase() ? `${entry.wordKu}, ${vocabGloss(entry, lang)}` : '';

  const add = () => {
    if (!entry || !addWordToDeck(entry.id)) return;
    setAdded(true);
    haptics.success();
    announce(t.words.added);
  };

  return (
    <>
      <View style={s.meaning}>
        <View style={s.heard}>
          <View style={s.word} accessible accessibilityLiveRegion="polite" accessibilityLabel={[`${ku}: ${gloss}`, headword].filter(Boolean).join('. ')}>
            <Txt v="lead">{ku}</Txt>
            <Txt>{gloss}</Txt>
            {headword ? <Txt v="small" color={c.ink2}>{headword}</Txt> : null}
          </View>
          {/* The recording says the dictionary form, so it goes only with that form. */}
          {entry && !headword ? <ListenButton wordId={entry.id} word={ku} style={s.listen} /> : null}
        </View>
        {added
          ? <Txt v="small" color={c.rightInk} style={s.added}>{t.words.added}</Txt>
          : entry && !inDeck && <Press onPress={add} feel="none" style={[s.add, { borderColor: c.line }]}><Txt v="smallStrong">{t.words.add}</Txt></Press>}
      </View>
      {says ? (
        <View style={[s.says, { borderTopColor: c.line }]} accessible>
          <Txt v="small" color={c.ink2}>{t.reader.sentence}</Txt>
          <Txt>{says}</Txt>
        </View>
      ) : null}
    </>
  );
}

const s = StyleSheet.create({
  page: { flex: 1 },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingHorizontal: 12, marginRight: 10, borderWidth: 1.5 },
  toggleText: { flexShrink: 1 },
  content: { paddingHorizontal: GUTTER + 4, paddingBottom: 32, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  gloss: { marginTop: 2, marginBottom: 22 },
  paragraph: { fontFamily: FONT.text, fontSize: 21, lineHeight: 37, marginBottom: 16 },
  glossed: { marginBottom: 32 },
  pairs: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 14 },
  glossedWord: { fontSize: 20, lineHeight: 28 },
  whole: { marginTop: 16, paddingLeft: 12, borderLeftWidth: 3 },
  quiz: { marginTop: 14 },
  bar: { paddingHorizontal: GUTTER, paddingTop: 14, alignItems: 'center', borderTopWidth: 1.5 },
  barText: { width: '100%', maxWidth: MAX_WIDTH, minHeight: 56, justifyContent: 'center' },
  meaning: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 12, rowGap: 6 },
  heard: { flexDirection: 'row', flexShrink: 1, gap: 4 },
  word: { flexShrink: 1 },
  /** In line with the word, which is taller than its letters. */
  listen: { marginTop: -8 },
  add: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, borderWidth: 1.5 },
  added: { flexShrink: 1 },
  says: { marginTop: 10, paddingTop: 10, borderTopWidth: 1 },
});
