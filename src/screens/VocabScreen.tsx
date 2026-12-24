import React, { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GUTTER, MAX_WIDTH } from '../theme';
import { useColors } from '../theme/themeContext';
import { useLang } from '../i18n/LanguageProvider';
import { themeLabel } from '../i18n/content';
import { useChrome } from '../hooks/useChrome';
import { useNow } from '../hooks/useNow';
import { useTrackContent } from '../hooks/useTrackContent';
import { RootStackParamList } from '../navigation/AppNavigator';
import { selectDueVocabIds, selectWeakVocabIds, useProgressStore } from '../stores/progressStore';
import { holdOf } from '../utils/hold';
import EmptyState from '../components/ui/EmptyState';
import FocusAwareStatusBar from '../components/ui/FocusAwareStatusBar';
import Icon from '../components/ui/Icon';
import { sentence } from '../components/ui/Ku';
import Meter from '../components/ui/Meter';
import NextStep from '../components/ui/NextStep';
import PageTitle from '../components/ui/PageTitle';
import Press from '../components/ui/Press';
import Row from '../components/ui/Row';
import Txt from '../components/ui/Txt';
import FindWords from '../components/words/FindWords';

export default function VocabScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const width = Math.min(useWindowDimensions().width, MAX_WIDTH) - GUTTER * 2;
  const c = useColors();
  const { t, lang } = useLang();
  const chrome = useChrome();
  const { vocabulary, vocabThemes, getVocabByTheme } = useTrackContent();
  const mastery = useProgressStore((st) => st.vocabMastery);
  // Re-evaluated on focus / foreground / midnight so due reviews appear on time.
  const now = useNow();
  const [finding, setFinding] = useState(false);
  const stopFinding = useCallback(() => setFinding(false), []);

  const due = useMemo(() => selectDueVocabIds(mastery, now).length, [mastery, now]);
  const weak = useMemo(() => selectWeakVocabIds(mastery).length, [mastery]);
  const themes = useMemo(() => vocabThemes.map((theme) => {
    const holds = getVocabByTheme(theme.id).map((w) => holdOf(mastery[w.id]?.masteryLevel));
    return { theme, count: holds.length, met: holds.some((h) => h > 0), unseen: holds.includes(0), known: holds.reduce<number>((n, h) => n + h, 0) / (3 * Math.max(1, holds.length)) };
  }), [vocabThemes, getVocabByTheme, mastery]);

  if (finding) return <><FocusAwareStatusBar /><FindWords words={vocabulary} mastery={mastery} now={now} onExit={stopFinding} onPractice={(word) => navigation.navigate('Flashcard', { theme: word.theme, vocabId: word.id })} /></>;

  const review = () => navigation.navigate('Flashcard', { mode: 'review' });
  const practise = () => navigation.navigate('Flashcard', { mode: 'weak' });
  const open = (theme: string) => navigation.navigate('Flashcard', { theme });
  const rapid = () => navigation.navigate('RapidFire');
  const fresh = themes.find((x) => x.unseen);

  return (
    <View style={[s.page, { backgroundColor: c.wall, paddingTop: insets.top }]}>
      <FocusAwareStatusBar />
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <PageTitle ku={chrome.vocabHeader} gloss={t.words.title} />

        {vocabulary.length === 0 ? <EmptyState motif="chest" titleKu={chrome.noWordsTitle} title={t.words.emptyTitle} message={t.words.emptyMessage} /> : (
          <View style={{ width }}>
            {/* One suggestion, and always one that can be finished: what is due, else a theme with new words in it, else a game. */}
            {due > 0
              ? <NextStep big={String(due)} title={t.words.toReview(due)} note={`${t.home.reviewWhy}.`} action={t.words.reviewNow} onPress={review} />
              : fresh
                ? <NextStep big={sentence(fresh.theme.labelKu)} title={themeLabel(fresh.theme, lang)} note={t.words.count(fresh.count)} action={t.unit.start} onPress={() => open(fresh.theme.id)} />
                : <NextStep title={t.words.rapid} note={t.words.rapidWhy} action={t.unit.start} onPress={rapid} />}

            <View style={s.group}>
              {weak > 0 && <Row title={t.words.weak} sub={t.words.weakWhy} end={<Txt v="smallStrong">{weak}</Txt>} onPress={practise} accessibilityLabel={`${t.words.weak}, ${t.words.count(weak)}`} />}
              {(due > 0 || fresh) && <Row title={t.words.rapid} sub={t.words.rapidWhy} onPress={rapid} accessibilityLabel={`${t.words.rapid}. ${t.words.rapidWhy}`} />}
            </View>

            <Txt v="lead" accessibilityRole="header" style={s.heading}>{t.words.themes}</Txt>
            <Press onPress={() => setFinding(true)} style={[s.search, { borderColor: c.line, backgroundColor: c.raised }]} accessibilityLabel={t.words.search}>
              <Icon name="search" color={c.ink2} size={22} />
              <Txt color={c.ink2} style={s.fill} numberOfLines={1}>{t.words.search}</Txt>
            </Press>
            {themes.map(({ theme, count, met, known }) => {
              const title = themeLabel(theme, lang), ku = sentence(theme.labelKu);
              return (
                <Row
                  key={theme.id}
                  title={title}
                  sub={`${ku} · ${t.words.count(count)}`}
                  end={met ? <Meter value={known} /> : null}
                  onPress={() => open(theme.id)}
                  accessibilityLabel={t.words.themeA11y(`${title}, ${ku}`, Math.round(known * 100), count)}
                />
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1 },
  fill: { flex: 1 },
  content: { flexGrow: 1, alignItems: 'center', paddingTop: 14, paddingBottom: 32 },
  group: { marginTop: 14 },
  heading: { marginTop: 32, marginBottom: 12 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingHorizontal: 14, marginBottom: 14, borderWidth: 1.5 },
});
