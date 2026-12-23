import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SPACING, RADIUS, FONT_SIZE, SHADOWS, ThemeColors } from '../../theme';
import { useColors } from '../../theme/ThemeProvider';
import { useTightText } from '../../theme/useTightText';
import { legibleOn } from '../../theme/contrast';
import { useLang } from '../../i18n/LanguageProvider';
import { Story, sentenceTranslation, storySentences, storyText } from '../../data/stories';
import { useAmbientMotion } from '../../hooks/useAmbientMotion';
import { announce } from '../../hooks/useAnnounce';
import { haptics } from '../../utils/haptics';
import { KilimDiamond } from '../ui/KurdishDecorations';
import { WordPosition, bare } from './storyWords';

interface Props {
  story: Story;
  /** The word whose meaning is open; it is highlighted and kept in view. */
  selected: WordPosition | null;
  onSelect: (at: WordPosition) => void;
  onStartQuiz: () => void;
  bottomInset: number;
}

/**
 * The text of a story. Every word is a control of its own rather than a stretch
 * of one Text, because neither VoiceOver nor TalkBack can reach words inside a
 * Text one by one. The marker above a paragraph speaks it as a whole, and is a
 * heading, so a listener can also go from paragraph to paragraph.
 */
export default function StoryText({ story, selected, onSelect, onStartQuiz, bottomInset }: Props) {
  const c = useColors();
  const { t, lang } = useLang();
  const { fontScale } = useWindowDimensions();
  const s = useMemo(() => makeStyles(c), [c]);
  const tight = useTightText();
  const motion = useAmbientMotion();
  const [translated, setTranslated] = useState<number[]>([]);

  // One entry per paragraph: what its sentences say, in order.
  const translations = useMemo(() => {
    const sentences = storySentences(story);
    return story.paragraphs.map((_, pi) =>
      sentences.filter((x) => x.paragraph === pi).map((x) => sentenceTranslation(x, lang)).filter(Boolean).join(' '));
  }, [story, lang]);

  // Where everything was laid out, each measured from its own parent.
  const scroll = useRef<ScrollView>(null);
  const offset = useRef(0);
  const viewport = useRef(0);
  const paragraphTop = useRef<number[]>([]);
  const wordsTop = useRef<number[]>([]);
  const wordBox = useRef<Record<string, { y: number; height: number }>>({});

  // The panel takes its height from this view, so the tapped word can end up
  // below the edge. Called when either of the two changes.
  const showSelected = () => {
    const box = selected && wordBox.current[`${selected.paragraph}:${selected.word}`];
    if (!box || !viewport.current) return;
    const top = (paragraphTop.current[selected.paragraph] ?? 0) + (wordsTop.current[selected.paragraph] ?? 0) + box.y;
    const above = top - SPACING.md;
    const below = top + box.height + SPACING.md - viewport.current;
    const y = above < offset.current ? above : below > offset.current ? below : null;
    if (y !== null) scroll.current?.scrollTo({ y: Math.max(0, y), animated: motion });
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(showSelected, [selected]);

  const toggleTranslation = (pi: number) => {
    haptics.selection();
    const open = translated.includes(pi);
    setTranslated(open ? translated.filter((x) => x !== pi) : [...translated, pi]);
    if (!open) announce(translations[pi]);
  };

  // Half a word space on either side of each word. It grows with the text, as a space does.
  const halfSpace = 3 * Math.max(1, fontScale);

  return (
    <ScrollView
      ref={scroll}
      style={s.scroll}
      contentContainerStyle={[s.content, { paddingBottom: bottomInset + SPACING.xl }]}
      onLayout={(e) => { viewport.current = e.nativeEvent.layout.height; showSelected(); }}
      onScroll={(e) => { offset.current = e.nativeEvent.contentOffset.y; }}
      scrollEventThrottle={16}
    >
      <View style={s.hintRow}>
        <Ionicons name="hand-left-outline" size={14} color={c.gray[500]} />
        <Text style={s.hint}>{t.story.tapHint}</Text>
      </View>

      {story.paragraphs.map((paragraph, pi) => {
        const open = translated.includes(pi);
        return (
          <View
            key={pi}
            style={[s.paragraph, { borderLeftColor: story.accent }]}
            onLayout={(e) => { paragraphTop.current[pi] = e.nativeEvent.layout.y; }}
          >
            <View style={s.marker}>
              <View
                style={s.markerNumber}
                accessible
                accessibilityRole="header"
                accessibilityLabel={`${t.story.paragraphA11y(pi + 1)}. ${storyText(paragraph)}`}
              >
                <KilimDiamond size={16} color={story.accent} />
                <Text style={[s.number, { color: legibleOn(story.accent, c.white) }]}>{pi + 1}</Text>
              </View>
              {translations[pi] ? (
                <Pressable
                  style={s.toggle}
                  onPress={() => toggleTranslation(pi)}
                  accessibilityRole="button"
                  accessibilityLabel={`${open ? t.story.hideTranslation : t.story.showTranslation}. ${t.story.paragraphA11y(pi + 1)}`}
                  accessibilityState={{ expanded: open }}
                >
                  <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={14} color={c.fireText} />
                  <Text style={s.toggleText}>{open ? t.story.hideTranslation : t.story.showTranslation}</Text>
                </Pressable>
              ) : null}
            </View>

            {/* Pulled out by the same half space, so a line starts at the edge of the text. */}
            <View style={[s.words, { marginHorizontal: -halfSpace }]} onLayout={(e) => { wordsTop.current[pi] = e.nativeEvent.layout.y; }}>
              {paragraph.map((word, wi) => {
                const isSelected = selected?.paragraph === pi && selected.word === wi;
                return (
                  <Pressable
                    key={wi}
                    style={[s.word, { paddingHorizontal: halfSpace }, isSelected && s.wordSelected]}
                    onPress={() => onSelect({ paragraph: pi, word: wi })}
                    onLayout={(e) => { wordBox.current[`${pi}:${wi}`] = e.nativeEvent.layout; }}
                    accessibilityRole="button"
                    accessibilityLabel={bare(word.ku)}
                    accessibilityHint={t.story.wordHintA11y}
                    accessibilityState={{ selected: isSelected }}
                  >
                    <Text style={[s.wordText, isSelected && s.wordTextSelected]}>{word.ku}</Text>
                  </Pressable>
                );
              })}
            </View>

            {open ? <Text style={s.translation}>{translations[pi]}</Text> : null}
          </View>
        );
      })}

      {story.comprehensionQuestions.length > 0 ? (
        <Pressable
          style={({ pressed }) => [s.quizBtn, tight && s.quizBtnTight, pressed && s.quizBtnPressed]}
          onPress={onStartQuiz}
          accessibilityRole="button"
          accessibilityLabel={`${t.story.testComprehension}. ${t.story.questionsCount(story.comprehensionQuestions.length)}`}
        >
          {/* With large text the icons go above, or long words are split beside them. */}
          <View style={tight && s.quizBtnIconsAbove}>
            <View style={s.quizBtnIcon}>
              <Ionicons name="help-circle" size={22} color={c.onAccent} />
            </View>
            {tight ? <Ionicons name="arrow-forward" size={20} color={c.fireText} /> : null}
          </View>
          <View style={!tight && s.quizBtnInfo}>
            <Text style={s.quizBtnText}>{t.story.testComprehension}</Text>
            <Text style={s.quizBtnSub}>{t.story.questionsCount(story.comprehensionQuestions.length)}</Text>
          </View>
          {tight ? null : <Ionicons name="arrow-forward" size={20} color={c.fireText} />}
        </Pressable>
      ) : null}
    </ScrollView>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  scroll: { flex: 1 },
  content: { paddingHorizontal: SPACING.lg },
  hintRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, marginBottom: SPACING.md },
  hint: { fontSize: FONT_SIZE.xs, color: c.gray[500], flexShrink: 1 },

  paragraph: { marginBottom: SPACING.md, backgroundColor: c.white, paddingHorizontal: SPACING.md, paddingBottom: SPACING.sm, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: c.cream[200], borderLeftWidth: 3, ...SHADOWS.sm },
  marker: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' },
  markerNumber: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingRight: SPACING.md },
  number: { fontSize: FONT_SIZE.xs, fontWeight: '800', letterSpacing: 1 },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44, paddingLeft: SPACING.sm },
  toggleText: { fontSize: FONT_SIZE.xs, fontWeight: '700', color: c.fireText, flexShrink: 1 },

  words: { flexDirection: 'row', flexWrap: 'wrap' },
  // As tall as a finger. One-letter words get a little width as well; more would tear the line apart.
  word: { minHeight: 44, minWidth: 24, maxWidth: '100%', justifyContent: 'center', alignItems: 'center', borderRadius: RADIUS.sm },
  wordSelected: { backgroundColor: c.highlightBg },
  wordText: { fontSize: 19, color: c.midnight[800], fontWeight: '500' },
  wordTextSelected: { color: c.highlightText, textDecorationLine: 'underline' },
  translation: { fontSize: FONT_SIZE.md, lineHeight: 23, color: c.gray[600], paddingVertical: SPACING.sm, borderTopWidth: 1, borderTopColor: c.gray[100] },

  quizBtn: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, backgroundColor: c.fireSoft, padding: SPACING.md, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: c.fireSoftBorder, marginTop: SPACING.sm },
  quizBtnTight: { flexDirection: 'column', alignItems: 'stretch', gap: SPACING.sm },
  quizBtnIconsAbove: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  quizBtnPressed: { backgroundColor: c.fireSoftBorder },
  quizBtnIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: c.fireSolid, justifyContent: 'center', alignItems: 'center' },
  quizBtnInfo: { flex: 1 },
  quizBtnText: { fontSize: FONT_SIZE.md, fontWeight: '700', color: c.fireText },
  quizBtnSub: { fontSize: FONT_SIZE.xs, color: c.gray[600], marginTop: 1 },
});
