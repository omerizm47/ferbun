import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FONT, GUTTER, MAX_WIDTH } from '../../theme';
import { useColors } from '../../theme/themeContext';
import { useLang } from '../../i18n/LanguageProvider';
import { storyTitleGloss, storyWordGloss } from '../../i18n/content';
import { Story, StoryWord } from '../../data/stories';
import Btn from '../ui/Btn';
import Icon from '../ui/Icon';
import Ku from '../ui/Ku';
import Press from '../ui/Press';
import TopBar from '../ui/TopBar';
import Txt from '../ui/Txt';

/** The word without the punctuation it carries in the sentence. */
export const bareWord = (s: string) => s.replace(/^[\s"'“”«»(]+|[\s.,!?;:"'“”«»)…]+$/g, '');

/** Its meaning, likewise; brackets stay, because "(of)" and "(in)" are part of the gloss. */
const bareGloss = (s: string) => s.replace(/^[\s"“«]+|[\s.,!?;:…"”»]+$/g, '');

interface Props {
  story: Story;
  word: StoryWord | null;
  onWord: (word: StoryWord) => void;
  /** Every meaning printed under its word, for reading without tapping. */
  glossed: boolean;
  onToggleGlosses: () => void;
  onExit: () => void;
  onQuiz: () => void;
}

/**
 * The page and, under it, a bar that always shows the last word tapped. Nothing
 * covers the text and nothing has to be closed, so the reading never stops. With
 * the meanings printed on the page, the bar goes and the words are only text.
 */
export default function Reader({ story, word, onWord, glossed, onToggleGlosses, onExit, onQuiz }: Props) {
  const c = useColors();
  const { t, lang } = useLang();
  const insets = useSafeAreaInsets();
  const picked = word && bareWord(word.ku);
  const mark = { backgroundColor: c.block, color: c.onBlock };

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
      <ScrollView contentContainerStyle={[s.content, glossed && { paddingBottom: insets.bottom + 32 }]} showsVerticalScrollIndicator={false}>
        <Ku max="title" accessibilityRole="header">{story.title}</Ku>
        <Txt color={c.ink2} style={s.gloss}>{storyTitleGloss(story, lang)}</Txt>

        {story.paragraphs.map((paragraph, pi) => (glossed ? (
          <View key={pi} style={s.glossed}>
            {paragraph.map((w, wi) => (
              <View key={wi} accessible accessibilityLabel={w.isPunctuation ? w.ku : `${bareWord(w.ku)}: ${bareGloss(storyWordGloss(w, lang))}`}>
                <Txt style={s.glossedWord}>{w.ku}</Txt>
                {!w.isPunctuation && <Txt v="small" color={c.ink2}>{bareGloss(storyWordGloss(w, lang))}</Txt>}
              </View>
            ))}
          </View>
        ) : (
          <Txt key={pi} style={s.paragraph}>
            {paragraph.map((w, wi) => (
              // The paragraph has been scaled already; left alone, these would grow a second time.
              <Text key={wi} allowFontScaling={false}>
                <Text
                  allowFontScaling={false}
                  onPress={w.isPunctuation ? undefined : () => onWord(w)}
                  style={picked && picked === bareWord(w.ku) ? mark : undefined}
                  accessibilityRole={w.isPunctuation ? undefined : 'button'}
                  accessibilityLabel={w.isPunctuation ? undefined : t.reader.wordA11y(bareWord(w.ku))}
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
        <View style={[s.bar, { backgroundColor: c.raised, borderTopColor: c.line, paddingBottom: insets.bottom + 14 }]} accessibilityLiveRegion="polite">
          <View style={s.barText}>
            {word && picked ? (
              <>
                <Txt v="lead" numberOfLines={1} adjustsFontSizeToFit>{picked}</Txt>
                <Txt>{bareGloss(storyWordGloss(word, lang))}</Txt>
              </>
            ) : <Txt color={c.ink2}>{t.reader.tapHint}</Txt>}
          </View>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1 },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingHorizontal: 12, marginRight: 10, borderWidth: 1.5 },
  toggleText: { flexShrink: 1 },
  content: { paddingHorizontal: GUTTER + 4, paddingBottom: 32, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  gloss: { marginTop: 2, marginBottom: 22 },
  paragraph: { fontFamily: FONT.text, fontSize: 21, lineHeight: 37, marginBottom: 16 },
  glossed: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 14, marginBottom: 28 },
  glossedWord: { fontSize: 20, lineHeight: 28 },
  quiz: { marginTop: 14 },
  bar: { paddingHorizontal: GUTTER, paddingTop: 14, alignItems: 'center', borderTopWidth: 1.5 },
  barText: { width: '100%', maxWidth: MAX_WIDTH, minHeight: 56, justifyContent: 'center' },
});
