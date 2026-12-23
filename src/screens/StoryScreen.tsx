import React, { useMemo, useRef, useState } from 'react';
import { View, StyleSheet, StatusBar } from 'react-native';
import { useNavigation, usePreventRemove, useRoute, RouteProp } from '@react-navigation/native';
import { ThemeColors } from '../theme';
import { useTheme } from '../theme/ThemeProvider';
import { useLang } from '../i18n/LanguageProvider';
import { storyTitleGloss, storyWordGloss } from '../i18n/content';
import { sentenceAt } from '../data/stories';
import { spokenPair } from '../data/chrome';
import { useChrome } from '../hooks/useChrome';
import { useTrackContent } from '../hooks/useTrackContent';
import { announce } from '../hooks/useAnnounce';
import { RootStackParamList } from '../navigation/AppNavigator';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { haptics } from '../utils/haptics';
import ScreenHeader from '../components/ui/ScreenHeader';
import EmptyState from '../components/ui/EmptyState';
import MotifTile from '../components/ui/MotifTile';
import { toIconName } from '../utils/icons';
import StoryQuiz from '../components/story/StoryQuiz';
import StoryText from '../components/story/StoryText';
import WordPanel from '../components/story/WordPanel';
import { WordPosition, bare, vocabEntryFor } from '../components/story/storyWords';

type RP = RouteProp<RootStackParamList, 'Story'>;

export default function StoryScreen() {
  const navigation = useNavigation();
  const route = useRoute<RP>();
  const { getStoryById, vocabulary } = useTrackContent();
  const story = getStoryById(route.params.storyId);
  const [selected, setSelected] = useState<WordPosition | null>(null);
  const [inQuiz, setInQuiz] = useState(false);
  const leavingRef = useRef(false);
  const insets = useSafeAreaInsets();
  const { colors: c, scheme } = useTheme();
  const { t, lang } = useLang();
  const chrome = useChrome();
  const s = useMemo(() => makeStyles(c), [c]);

  // The phone's back button and the swipe from the edge close an open word
  // first. The arrow in the header says where it leads, so it goes there. The
  // quiz looks after itself in the same way (see StoryQuiz). A reset is not a
  // step back: a tapped reminder of the other variety closes every open screen,
  // and this story is not part of that variety.
  usePreventRemove(selected !== null, ({ data }) => {
    if (leavingRef.current || data.action.type === 'RESET') navigation.dispatch(data.action);
    else setSelected(null);
  });

  if (!story) {
    return (
      <View style={[s.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <EmptyState
          icon="book-outline"
          titleKu={chrome.storyNotFoundTitle}
          title={t.story.notFoundTitle}
          message={t.story.notFoundMessage}
          actionLabel={t.common.goBack}
          onAction={() => navigation.goBack()}
        />
      </View>
    );
  }

  const leaveStory = () => {
    leavingRef.current = true;
    navigation.goBack();
  };

  const selectWord = (at: WordPosition) => {
    const word = story.paragraphs[at.paragraph][at.word];
    setSelected(at);
    haptics.selection();
    announce(spokenPair(bare(word.ku), bare(storyWordGloss(word, lang))));
  };

  const startQuiz = () => {
    haptics.selection();
    setSelected(null);
    setInQuiz(true);
  };

  const word = selected && story.paragraphs[selected.paragraph][selected.word];

  return (
    <View style={s.container}>
      <StatusBar barStyle={scheme === 'dark' ? 'light-content' : 'dark-content'} />

      {/* Stays in place under the quiz, so the reader comes back to the line they left. */}
      <View
        style={s.container}
        accessibilityElementsHidden={inQuiz}
        importantForAccessibility={inQuiz ? 'no-hide-descendants' : 'auto'}
      >
        <ScreenHeader
          titleEn={storyTitleGloss(story, lang)}
          titleKu={story.title}
          onBack={leaveStory}
          topInset={insets.top}
          accent={story.accent}
          right={<MotifTile icon={toIconName(story.icon)} color={story.accent} size={36} />}
        />
        <StoryText
          story={story}
          selected={selected}
          onSelect={selectWord}
          onStartQuiz={startQuiz}
          bottomInset={selected ? 0 : insets.bottom}
        />
        {selected && word ? (
          <WordPanel
            key={`${selected.paragraph}:${selected.word}`}
            word={word}
            sentence={sentenceAt(story, selected.paragraph, selected.word)}
            entry={vocabEntryFor(word, story, vocabulary)}
            bottomInset={insets.bottom}
            onClose={() => setSelected(null)}
          />
        ) : null}
      </View>

      {inQuiz ? (
        <View style={StyleSheet.absoluteFill}>
          <StoryQuiz story={story} topInset={insets.top} bottomInset={insets.bottom} onClose={() => setInQuiz(false)} />
        </View>
      ) : null}
    </View>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.cream[50] },
});
