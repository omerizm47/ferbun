import React, { useCallback, useMemo, useState } from 'react';
import { BackHandler, FlatList, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FIELD, FONT, GUTTER, MAX_WIDTH } from '../../theme';
import { useTheme } from '../../theme/themeContext';
import { useLang } from '../../i18n/LanguageProvider';
import { vocabGloss } from '../../i18n/content';
import { searchVocabulary } from '../../data/orthography';
import type { VocabMastery, VocabWord } from '../../data/types';
import { Hold, holdOf } from '../../utils/hold';
import Icon from '../ui/Icon';
import Meter from '../ui/Meter';
import Press from '../ui/Press';
import Txt from '../ui/Txt';
import WordSheet from './WordSheet';

type Filter = 'all' | Hold;

interface Props {
  words: VocabWord[];
  mastery: Record<string, VocabMastery>;
  now: number;
  onExit: () => void;
  /** Opens the cards of its theme at this word. */
  onPractice: (word: VocabWord) => void;
}

/** Search and filter the whole dictionary. Accents may be left out: "ciya" finds çiya. */
export default function FindWords({ words, mastery, now, onExit, onPractice }: Props) {
  const { colors: c, scheme } = useTheme();
  const { t, lang } = useLang();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [open, setOpen] = useState<VocabWord | null>(null);

  // This is a mode of the Words tab, so the system back button must leave the
  // mode before it leaves the app. Only while the tab is in front: it stays
  // mounted behind the others, and would swallow their back button too.
  useFocusEffect(useCallback(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { onExit(); return true; });
    return () => sub.remove();
  }, [onExit]));

  const index = useMemo(() => words.map((word) => ({ word, hold: holdOf(mastery[word.id]?.masteryLevel) })), [words, mastery]);
  const wanted = query.trim();
  // Somebody typing a word wants that word, whatever the filter was left on. The best match comes first.
  const results = useMemo(() => {
    if (!wanted) return index.filter((x) => filter === 'all' || x.hold === filter);
    const byId = new Map(index.map((x) => [x.word.id, x]));
    return searchVocabulary(words, wanted, lang).map((w) => byId.get(w.id)!);
  }, [index, words, wanted, filter, lang]);

  const filters: { id: Filter; label: string }[] = [
    { id: 'all', label: t.words.all },
    { id: 1, label: t.words.learning },
    { id: 2, label: t.words.familiar },
    { id: 3, label: t.words.mastered },
    { id: 0, label: t.words.unseen },
  ];
  const countOf = (id: Filter) => (id === 'all' ? index.length : index.filter((x) => x.hold === id).length);

  const renderItem = useCallback(({ item }: { item: (typeof index)[number] }) => (
    <Press onPress={() => setOpen(item.word)} style={[s.row, { borderTopColor: c.line }]} accessibilityLabel={`${item.word.wordKu}, ${vocabGloss(item.word, lang)}`}>
      <View style={s.fill}>
        <Txt v="lead">{item.word.wordKu}</Txt>
        <Txt color={c.ink2}>{vocabGloss(item.word, lang)}</Txt>
      </View>
      {item.hold > 0 && <Meter value={item.hold / 3} />}
    </Press>
  ), [c, lang]);

  return (
    <View style={[s.page, { backgroundColor: c.wall, paddingTop: insets.top + 6 }]}>
      <View style={s.bar}>
        <Press onPress={onExit} style={s.icon} accessibilityLabel={t.common.goBack}><Icon name="back" color={c.ink} /></Press>
        <TextInput
          style={[s.input, { color: c.ink, borderColor: c.ink, backgroundColor: c.raised }]}
          placeholder={t.words.search}
          placeholderTextColor={c.ink2}
          selectionColor={c.ink}
          cursorColor={c.ink}
          keyboardAppearance={scheme}
          value={query}
          onChangeText={setQuery}
          autoFocus
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          accessibilityLabel={t.words.search}
          maxFontSizeMultiplier={1.4}
        />
        {query.length > 0 && <Press onPress={() => setQuery('')} style={[s.icon, s.clear]} accessibilityLabel={t.words.clearSearch}><Icon name="close" color={c.ink2} size={20} /></Press>}
      </View>
      {!wanted && (
        <View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.filters} keyboardShouldPersistTaps="handled">
            {filters.map((f) => {
              const on = filter === f.id;
              return (
                <Press key={String(f.id)} onPress={() => setFilter(f.id)} style={[s.filter, { borderBottomColor: on ? c.ink : 'transparent' }]} accessibilityState={{ selected: on }}>
                  <Txt v={on ? 'smallStrong' : 'small'} color={on ? c.ink : c.ink2}>{`${f.label} ${countOf(f.id)}`}</Txt>
                </Press>
              );
            })}
          </ScrollView>
        </View>
      )}
      <FlatList
        data={results}
        keyExtractor={(x) => x.word.id}
        renderItem={renderItem}
        contentContainerStyle={s.list}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        initialNumToRender={12}
        ListEmptyComponent={<Txt color={c.ink2} style={s.none}>{wanted ? t.words.noMatch(wanted) : t.words.noneHere}</Txt>}
      />
      {open && <WordSheet word={open} mastery={mastery[open.id]} now={now} onClose={() => setOpen(null)} onPractice={(word) => { setOpen(null); onPractice(word); }} />}
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1 },
  fill: { flex: 1 },
  bar: { flexDirection: 'row', alignItems: 'center', paddingLeft: 8, paddingRight: GUTTER, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  icon: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  clear: { position: 'absolute', right: GUTTER },
  input: { ...FIELD, flex: 1, minHeight: 50, borderWidth: 2, paddingLeft: 14, paddingRight: 46, fontFamily: FONT.bold, fontSize: 17 },
  filters: { paddingHorizontal: GUTTER, gap: 18, paddingTop: 8 },
  filter: { minHeight: 44, justifyContent: 'center', borderBottomWidth: 3 },
  list: { paddingHorizontal: GUTTER, paddingTop: 10, paddingBottom: 32, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1, paddingVertical: 10 },
  none: { paddingVertical: 24 },
});
