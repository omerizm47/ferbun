import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GUTTER, MAX_WIDTH } from '../theme';
import { useColors } from '../theme/themeContext';
import { useLang } from '../i18n/LanguageProvider';
import { storyDescription, storyTitleGloss } from '../i18n/content';
import { Story, storyReadMinutes } from '../data/stories';
import { useChrome } from '../hooks/useChrome';
import { useTrackContent } from '../hooks/useTrackContent';
import { storyCover } from '../kilim/covers';
import { RootStackParamList } from '../navigation/AppNavigator';
import { useProgressStore } from '../stores/progressStore';
import Motif from '../components/kilim/Motif';
import EmptyState from '../components/ui/EmptyState';
import FocusAwareStatusBar from '../components/ui/FocusAwareStatusBar';
import Icon from '../components/ui/Icon';
import NextStep from '../components/ui/NextStep';
import PageTitle from '../components/ui/PageTitle';
import Row from '../components/ui/Row';
import Txt from '../components/ui/Txt';

const LEVELS: Story['level'][] = ['beginner', 'intermediate', 'advanced'];

/** The next story to read, with one button. The rest of the shelf below it. */
export default function StoriesListScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const width = Math.min(useWindowDimensions().width, MAX_WIDTH) - GUTTER * 2;
  const c = useColors();
  const { t, lang } = useLang();
  const chrome = useChrome();
  const { stories } = useTrackContent();
  // Subscribe to the data itself (not a getter) so a newly read story is woven at once.
  const read = useProgressStore((st) => st.completedStories);
  const shelf = useMemo(() => stories.map((story, i) => ({ story, ...storyCover(story, i) })), [stories]);
  const upNext = shelf.find((x) => !read[x.story.id]);
  const open = (story: Story) => navigation.navigate('Story', { storyId: story.id });

  return (
    <View style={[s.page, { backgroundColor: c.wall, paddingTop: insets.top }]}>
      <FocusAwareStatusBar />
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <PageTitle ku={chrome.storiesHeader} gloss={t.stories.title} />
        {stories.length === 0 && <EmptyState motif="book" title={t.stories.emptyTitle} message={t.stories.emptyMessage} />}

        <View style={{ width }}>
          {upNext && (
            <NextStep
              emblem={{ name: upNext.motif, palette: upNext.dyes }}
              over={`${t.stories.minutes(storyReadMinutes(upNext.story))} · ${t.stories.questions(upNext.story.comprehensionQuestions.length)}`}
              big={upNext.story.title}
              title={storyTitleGloss(upNext.story, lang)}
              note={storyDescription(upNext.story, lang)}
              action={t.stories.read}
              onPress={() => open(upNext.story)}
            />
          )}

          {LEVELS.map((level) => {
            const group = shelf.filter((x) => x.story.level === level && x !== upNext);
            if (group.length === 0) return null;
            return (
              <View key={level} style={s.group}>
                <Txt v="lead" accessibilityRole="header" style={s.heading}>{t.stories.levels[level]}</Txt>
                {group.map(({ story, motif, dyes }) => {
                  const done = !!read[story.id], title = storyTitleGloss(story, lang), minutes = t.stories.minutes(storyReadMinutes(story));
                  return (
                    <Row
                      key={story.id}
                      art={<Motif name={motif} palette={dyes} width={46} mode={done ? 'woven' : 'bare'} />}
                      title={title}
                      sub={`${story.title} · ${minutes}`}
                      end={done ? <Icon name="check" color={c.rightInk} size={22} weight={3} /> : null}
                      onPress={() => open(story)}
                      accessibilityLabel={`${title}, ${story.title}. ${done ? t.stories.finished : minutes}`}
                    />
                  );
                })}
              </View>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1 },
  content: { flexGrow: 1, alignItems: 'center', paddingTop: 14, paddingBottom: 32 },
  group: { marginTop: 32 },
  heading: { marginBottom: 12 },
});
