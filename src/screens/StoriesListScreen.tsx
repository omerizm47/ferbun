import React, { useMemo } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SPACING, RADIUS, FONT_SIZE, SHADOWS, ThemeColors } from '../theme';
import { useTheme } from '../theme/ThemeProvider';
import { solidPair } from '../theme/contrast';
import { useLang } from '../i18n/LanguageProvider';
import { formatPercent, storyTitleGloss, storyDescription } from '../i18n/content';
import { Story, storyReadMinutes, storyWordCount } from '../data/stories';
import { TaughtChrome, bilingualKicker, spokenPair } from '../data/chrome';
import { useChrome } from '../hooks/useChrome';
import { useTrackContent } from '../hooks/useTrackContent';
import { RootStackParamList } from '../navigation/AppNavigator';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import FocusAwareStatusBar from '../components/ui/FocusAwareStatusBar';
import { haptics } from '../utils/haptics';
import { useProgressStore } from '../stores/progressStore';
import ScreenHeader from '../components/ui/ScreenHeader';
import MotifTile from '../components/ui/MotifTile';
import EmptyState from '../components/ui/EmptyState';
import { toIconName } from '../utils/icons';
import PressableScale from '../components/ui/PressableScale';
import { KilimDiamond } from '../components/ui/KurdishDecorations';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

const levelColors = (c: ThemeColors): Record<Story['level'], { bg: string; text: string; border: string }> => ({
  beginner: { bg: c.kurdishSoft, text: c.successText, border: c.kurdishSoftBorder },
  intermediate: { bg: c.fireSoft, text: c.fireText, border: c.fireSoftBorder },
  advanced: { bg: c.errorBg, text: c.error, border: c.errorBorder },
});

const levelSlot: Record<Story['level'], keyof TaughtChrome> = {
  beginner: 'levelBeginner',
  intermediate: 'levelIntermediate',
  advanced: 'levelAdvanced',
};

export default function StoriesListScreen() {
  const navigation = useNavigation<NavProp>();
  const insets = useSafeAreaInsets();
  const { colors: c, scheme } = useTheme();
  const { t, lang } = useLang();
  const chrome = useChrome();
  const s = useMemo(() => makeStyles(c), [c]);
  const levels = useMemo(() => levelColors(c), [c]);
  const { stories } = useTrackContent();
  // Subscribe to the data itself (not a getter) so a newly read story shows ✓ at once.
  const completedStories = useProgressStore((st) => st.completedStories);
  const storyBest = useProgressStore((st) => st.storyBest);
  const barStyle = scheme === 'dark' ? 'light-content' : 'dark-content';

  // A track with no stories has nothing to list, and the reading hint below the
  // header would be pointing at an empty page.
  if (stories.length === 0) {
    return (
      <View style={s.container}>
        <FocusAwareStatusBar barStyle={barStyle} />
        <ScreenHeader titleEn={t.stories.title} titleKu={chrome.storiesHeader} topInset={insets.top} emblem />
        <EmptyState
          icon="book-outline"
          title={t.stories.emptyTitle}
          message={t.stories.emptyMessage}
        />
      </View>
    );
  }

  return (
    <View style={s.container}>
      <FocusAwareStatusBar barStyle={barStyle} />
      <ScreenHeader titleEn={t.stories.title} titleKu={chrome.storiesHeader} topInset={insets.top} emblem />

      <ScrollView style={s.scroll} contentContainerStyle={s.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={s.hintRow}>
          <Ionicons name="hand-left-outline" size={14} color={c.gray[500]} />
          <Text style={s.hint}>{t.stories.hint}</Text>
        </View>

        {stories.map((story) => {
          const level = levels[story.level];
          const levelLabel = t.stories.level[story.level];
          const title = storyTitleGloss(story, lang);
          const description = storyDescription(story, lang);
          const wordCount = t.vocab.wordCount(storyWordCount(story));
          const minutes = `${storyReadMinutes(story)} ${t.stories.min}`;
          const questions = story.comprehensionQuestions.length;
          const questionCount = t.story.questionsCount(questions);
          const read = !!completedStories[story.id];
          const best = storyBest[story.id] === undefined ? null : t.story.best(formatPercent(storyBest[story.id], lang));
          const cta = solidPair(story.accent);
          return (
            <PressableScale
              key={story.id}
              style={s.card}
              onPress={() => { haptics.selection(); navigation.navigate('Story', { storyId: story.id }); }}
              accessibilityLabel={[
                spokenPair(story.title, title),
                ...(read ? [t.stories.done] : []),
                ...(best ? [best] : []),
                levelLabel, wordCount, minutes, questionCount, description,
              ].join('. ')}
            >
              <View style={[s.accentEdge, { backgroundColor: story.accent }]} />
              <View style={s.cardBody}>
                <View style={s.cardTop}>
                  <View>
                    <MotifTile icon={toIconName(story.icon)} color={story.accent} size={52} />
                    {read && (
                      <View style={s.readCheck}>
                        <Ionicons name="checkmark" size={11} color={c.onAccent} />
                      </View>
                    )}
                  </View>
                  <View style={s.cardInfo}>
                    <Text style={s.cardTitle}>{story.title}</Text>
                    <Text style={s.cardTitleGloss}>{title}</Text>
                  </View>
                </View>

                <Text style={s.cardDesc}>{description}</Text>

                <View style={s.metaRow}>
                  <View style={[s.metaChip, { backgroundColor: level.bg, borderColor: level.border }]}>
                    <Text style={[s.metaText, { color: level.text }]}>{bilingualKicker(chrome[levelSlot[story.level]], levelLabel)}</Text>
                  </View>
                  <View style={s.metaChip}>
                    <Ionicons name="text-outline" size={13} color={c.gray[500]} />
                    <Text style={s.metaText}>{wordCount}</Text>
                  </View>
                  <View style={s.metaChip}>
                    <Ionicons name="time-outline" size={13} color={c.gray[500]} />
                    <Text style={s.metaText}>{minutes}</Text>
                  </View>
                  <View style={s.metaChip}>
                    <Ionicons name="help-circle-outline" size={13} color={c.gray[500]} />
                    <Text style={s.metaText}>{bilingualKicker(chrome.questionsNoun && `${questions} ${chrome.questionsNoun}`, questionCount)}</Text>
                  </View>
                  {best ? (
                    <View style={s.metaChip}>
                      <Ionicons name="ribbon-outline" size={13} color={c.gray[500]} />
                      <Text style={s.metaText}>{best}</Text>
                    </View>
                  ) : null}
                </View>

                {read ? (
                  <View style={[s.readPill, s.donePill]}>
                    <Ionicons name="checkmark-done" size={14} color={c.successText} />
                    <Text style={[s.readText, { color: c.successText }]}>{bilingualKicker(chrome.storyRead, t.stories.done)}</Text>
                  </View>
                ) : (
                  <View style={[s.readPill, { backgroundColor: cta.fill }]}>
                    <Text style={[s.readText, { color: cta.on }]}>{bilingualKicker(chrome.storyReadCta, t.stories.readCta)}</Text>
                    <Ionicons name="arrow-forward" size={14} color={cta.on} />
                  </View>
                )}
              </View>
              <View style={s.cardCorner} pointerEvents="none">
                <KilimDiamond size={18} color={story.accent} />
              </View>
            </PressableScale>
          );
        })}
      </ScrollView>
    </View>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.cream[50] },
  hintRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 4, marginBottom: SPACING.md },
  hint: { fontSize: FONT_SIZE.xs, color: c.gray[500], flexShrink: 1 },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: SPACING.lg, paddingBottom: SPACING.xl },
  card: { flexDirection: 'row', backgroundColor: c.white, borderRadius: RADIUS.lg, marginBottom: 12, overflow: 'hidden', borderWidth: 1, borderColor: c.gray[100], ...SHADOWS.md },
  accentEdge: { width: 5 },
  cardBody: { flex: 1, padding: SPACING.md },
  cardCorner: { position: 'absolute', right: 12, top: 12, opacity: 0.16 },
  readCheck: { position: 'absolute', right: -3, bottom: -3, width: 18, height: 18, borderRadius: 9, backgroundColor: c.success, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: c.white },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  cardInfo: { flex: 1 },
  cardTitle: { fontSize: FONT_SIZE.lg, fontWeight: '800', color: c.midnight[800], letterSpacing: -0.3 },
  cardTitleGloss: { fontSize: FONT_SIZE.sm, color: c.gray[500], marginTop: 1 },
  cardDesc: { fontSize: FONT_SIZE.sm, color: c.gray[500], lineHeight: 20, marginTop: SPACING.md },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm, marginTop: SPACING.md },
  metaChip: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: c.gray[50], paddingHorizontal: 9, paddingVertical: 4, borderRadius: RADIUS.md, borderWidth: 1, borderColor: c.gray[100], maxWidth: '100%' },
  metaText: { fontSize: 11, fontWeight: '600', color: c.gray[500], flexShrink: 1 },
  readPill: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-end', gap: 5, marginTop: SPACING.md, paddingHorizontal: 12, paddingVertical: 7, borderRadius: RADIUS.lg },
  donePill: { backgroundColor: c.kurdishSoft, borderWidth: 1, borderColor: c.kurdishSoftBorder },
  readText: { fontSize: FONT_SIZE.xs, fontWeight: '700', flexShrink: 1 },
});
