import React, { useCallback, useMemo, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TextInput, TouchableOpacity, FlatList, KeyboardAvoidingView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SPACING, RADIUS, FONT_SIZE, SHADOWS, ThemeColors } from '../theme';
import { useTheme } from '../theme/ThemeProvider';
import { useLang } from '../i18n/LanguageProvider';
import { useChrome } from '../hooks/useChrome';
import { useTrackContent } from '../hooks/useTrackContent';
import { useNow } from '../hooks/useNow';
import { searchVocabulary } from '../data/orthography';
import { VocabWord } from '../data/types';
import { useProgressStore, selectDueVocabIds, selectWeakVocabIds } from '../stores/progressStore';
import { RootStackParamList } from '../navigation/AppNavigator';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import FocusAwareStatusBar from '../components/ui/FocusAwareStatusBar';
import { haptics } from '../utils/haptics';
import ScreenHeader from '../components/ui/ScreenHeader';
import EmptyState from '../components/ui/EmptyState';
import PracticeBanner from '../components/vocab/PracticeBanner';
import ThemeRow from '../components/vocab/ThemeRow';
import WordRow from '../components/vocab/WordRow';
import WordSheet from '../components/vocab/WordSheet';
import { Stage, stageLabel, stageOf } from '../components/vocab/stage';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

type Filter = 'all' | Stage;
const FILTERS: Filter[] = ['all', 'learning', 'familiar', 'mastered', 'not_studied'];

export default function VocabScreen() {
  const navigation = useNavigation<NavProp>();
  const insets = useSafeAreaInsets();
  const { colors: c, scheme } = useTheme();
  const { t, lang } = useLang();
  const chrome = useChrome();
  const s = useMemo(() => makeStyles(c), [c]);
  const { vocabulary, vocabThemes, getVocabByTheme } = useTrackContent();
  const barStyle = scheme === 'dark' ? 'light-content' : 'dark-content';

  const vocabMastery = useProgressStore((st) => st.vocabMastery);
  // Re-evaluated on focus / foreground / midnight so due reviews appear on time.
  const now = useNow();
  const dueCount = useMemo(() => selectDueVocabIds(vocabMastery, now).length, [vocabMastery, now]);
  const weakCount = useMemo(() => selectWeakVocabIds(vocabMastery).length, [vocabMastery]);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedWord, setSelectedWord] = useState<VocabWord | null>(null);
  const [selectedFilter, setSelectedFilter] = useState<Filter>('all');
  const searching = searchQuery.trim().length > 0;

  const filterCounts = useMemo(() => {
    const counts: Record<Filter, number> = { all: vocabulary.length, learning: 0, familiar: 0, mastered: 0, not_studied: 0 };
    vocabulary.forEach((word) => { counts[stageOf(vocabMastery[word.id])] += 1; });
    return counts;
  }, [vocabulary, vocabMastery]);

  const themes = useMemo(() => vocabThemes.map((theme) => {
    const words = getVocabByTheme(theme.id);
    return { theme, total: words.length, started: words.filter((word) => vocabMastery[word.id]).length };
  }), [vocabThemes, getVocabByTheme, vocabMastery]);

  // Best match first, so the filter only takes words away and never reorders them.
  const filteredWords = useMemo(() => {
    if (!searching && selectedFilter === 'all') return [];
    const found = searchVocabulary(vocabulary, searchQuery, lang);
    return selectedFilter === 'all' ? found : found.filter((word) => stageOf(vocabMastery[word.id]) === selectedFilter);
  }, [searching, searchQuery, selectedFilter, vocabMastery, vocabulary, lang]);

  // Stable across renders, so typing in the search field does not redraw every row.
  const openWord = useCallback((word: VocabWord) => { haptics.selection(); setSelectedWord(word); }, []);
  const closeWord = useCallback(() => setSelectedWord(null), []);
  const openTheme = useCallback((theme: string) => {
    haptics.selection();
    navigation.navigate('Flashcard', { theme });
  }, [navigation]);
  const practiceWord = useCallback((word: VocabWord) => {
    setSelectedWord(null);
    navigation.navigate('Flashcard', { theme: word.theme, vocabId: word.id });
  }, [navigation]);
  const renderWord = useCallback(
    ({ item }: { item: VocabWord }) => <WordRow word={item} stage={stageOf(vocabMastery[item.id])} onOpen={openWord} />,
    [vocabMastery, openWord],
  );

  // A track with no words has nothing to search, list or review, and the word
  // marathon it links to cannot deal a card either, so the whole toolbar goes.
  if (vocabulary.length === 0) {
    return (
      <View style={s.container}>
        <FocusAwareStatusBar barStyle={barStyle} />
        <ScreenHeader titleEn={t.vocab.title} titleKu={chrome.vocabHeader} topInset={insets.top} emblem />
        <EmptyState
          icon="albums-outline"
          titleKu={chrome.noWordsTitle}
          title={t.vocab.emptyTitle}
          message={t.vocab.emptyMessage}
        />
      </View>
    );
  }

  const listing = searching || selectedFilter !== 'all';

  return (
    // The keyboard lies over the window instead of shrinking it, on Android too,
    // so without this the last results stay behind it.
    <KeyboardAvoidingView style={s.container} behavior="padding">
      <FocusAwareStatusBar barStyle={barStyle} />
      <ScreenHeader titleEn={t.vocab.title} titleKu={chrome.vocabHeader} topInset={insets.top} emblem />

      {/* Search Input Bar */}
      <View style={s.searchContainer}>
        <Ionicons name="search" size={18} color={c.gray[400]} style={s.searchIcon} />
        <TextInput
          style={s.searchInput}
          placeholder={t.vocab.searchPlaceholder}
          placeholderTextColor={c.gray[400]}
          accessibilityLabel={t.vocab.searchPlaceholder}
          value={searchQuery}
          onChangeText={setSearchQuery}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          selectionColor={c.fire[500]}
          cursorColor={c.fire[500]}
          keyboardAppearance={scheme}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => { haptics.selection(); setSearchQuery(''); }} style={s.clearBtn} accessibilityRole="button" accessibilityLabel={t.vocab.clearSearchA11y}>
            <Ionicons name="close-circle" size={18} color={c.gray[400]} />
          </TouchableOpacity>
        )}
      </View>

      {/* Filter Chips Row */}
      <View style={s.filterWrapper}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={s.filterScrollContent}
        >
          {FILTERS.map((filter) => {
            const active = selectedFilter === filter;
            const label = filter === 'all' ? t.vocab.filterAll : stageLabel(filter, t);
            const count = filterCounts[filter];
            return (
              <TouchableOpacity
                key={filter}
                style={[s.filterChip, active && s.filterChipActive]}
                onPress={() => {
                  haptics.selection();
                  setSelectedFilter(filter);
                }}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel={`${label}, ${t.vocab.wordCount(count)}`}
                accessibilityState={{ selected: active }}
              >
                <Text style={[s.filterChipText, active && s.filterChipTextActive]}>
                  {label} ({count})
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {listing ? (
        <FlatList
          data={filteredWords}
          keyExtractor={(item) => item.id}
          renderItem={renderWord}
          style={s.scroll}
          contentContainerStyle={s.listContent}
          // The first tap on a result opens it instead of only closing the keyboard.
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          initialNumToRender={12}
          maxToRenderPerBatch={10}
          windowSize={5}
          removeClippedSubviews={true}
          ListEmptyComponent={
            <View style={s.emptySearch} accessibilityLiveRegion="polite">
              <Ionicons name={searching ? 'search-outline' : 'albums-outline'} size={48} color={c.gray[300]} style={s.emptyIcon} />
              <Text style={s.emptySearchText}>
                {searching || selectedFilter === 'all' ? t.vocab.noResults : t.vocab.filterEmpty[selectedFilter]}
              </Text>
            </View>
          }
        />
      ) : (
        <ScrollView style={s.scroll} contentContainerStyle={s.listContent} keyboardShouldPersistTaps="handled">
          {dueCount > 0 && (
            <PracticeBanner
              icon="albums"
              tone="green"
              title={t.review.title}
              sub={t.review.due(dueCount)}
              accessibilityLabel={`${t.review.a11y}. ${t.review.due(dueCount)}`}
              onPress={() => navigation.navigate('Flashcard', { mode: 'review' })}
            />
          )}
          {weakCount > 0 && (
            <PracticeBanner
              icon="barbell"
              title={t.review.weakTitle}
              sub={t.review.weakDue(weakCount)}
              accessibilityLabel={`${t.review.weakA11y}. ${t.review.weakDue(weakCount)}`}
              onPress={() => navigation.navigate('Flashcard', { mode: 'weak' })}
            />
          )}
          <PracticeBanner
            icon="flame"
            title={t.marathon.title}
            sub={t.marathon.bannerSub}
            accessibilityLabel={t.marathon.startA11y}
            onPress={() => navigation.navigate('RapidFire')}
          />

          {themes.map(({ theme, total, started }) => (
            <ThemeRow key={theme.id} theme={theme} total={total} started={started} onOpen={openTheme} />
          ))}
        </ScrollView>
      )}

      <WordSheet word={selectedWord} onClose={closeWord} onPractice={practiceWord} />
    </KeyboardAvoidingView>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.cream[50] },
  scroll: { flex: 1 },
  listContent: { paddingHorizontal: SPACING.lg, paddingTop: SPACING.xs, paddingBottom: 40 },

  // Search input bar
  searchContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: c.white, borderRadius: RADIUS.md, borderWidth: 1, borderColor: c.gray[200], marginHorizontal: SPACING.lg, marginVertical: SPACING.sm, paddingLeft: SPACING.md, ...SHADOWS.sm },
  searchIcon: { marginRight: SPACING.xs },
  searchInput: { flex: 1, minHeight: 46, paddingVertical: SPACING.sm, paddingRight: SPACING.sm, fontSize: FONT_SIZE.sm, color: c.midnight[800] },
  clearBtn: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },

  // Filter chips
  filterWrapper: { marginBottom: SPACING.sm },
  filterScrollContent: { paddingHorizontal: SPACING.lg, paddingVertical: 2, gap: SPACING.xs },
  filterChip: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 14, paddingVertical: 8, borderRadius: RADIUS.full, backgroundColor: c.white, borderWidth: 1, borderColor: c.gray[200], ...SHADOWS.sm },
  filterChipActive: { backgroundColor: c.fireSolid, borderColor: c.fireSolid },
  filterChipText: { fontSize: FONT_SIZE.xs, fontWeight: '600', color: c.gray[500] },
  filterChipTextActive: { color: c.onAccent },

  emptySearch: { alignItems: 'center', paddingVertical: 48 },
  emptyIcon: { marginBottom: 12 },
  emptySearchText: { fontSize: FONT_SIZE.sm, color: c.gray[500], textAlign: 'center', lineHeight: 20 },
});
