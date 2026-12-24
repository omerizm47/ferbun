import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GUTTER, MAX_WIDTH } from '../theme';
import { useTheme } from '../theme/themeContext';
import { useLang } from '../i18n/LanguageProvider';
import { vocabGloss } from '../i18n/content';
import { VocabWord } from '../data/types';
import { useChrome } from '../hooks/useChrome';
import { useTrackContent } from '../hooks/useTrackContent';
import { THEME_MOTIF, unitMotif } from '../kilim/motifs';
import { palette } from '../kilim/palettes';
import { RootStackParamList } from '../navigation/AppNavigator';
import { selectWeakVocabIds, useProgressStore } from '../stores/progressStore';
import { useSettingsStore } from '../stores/settingsStore';
import { haptics } from '../utils/haptics';
import { playSound } from '../utils/sounds';
import Btn from '../components/ui/Btn';
import EmptyState from '../components/ui/EmptyState';
import { sentence } from '../components/ui/Ku';
import Meter from '../components/ui/Meter';
import Rewards, { Reward, rewardsOf } from '../components/ui/Rewards';
import SystemBar from '../components/ui/SystemBar';
import Thread from '../components/ui/Thread';
import TopBar from '../components/ui/TopBar';
import Txt from '../components/ui/Txt';
import Card from '../components/words/Card';
import SwipeCard from '../components/words/SwipeCard';
import TurnCard from '../components/words/TurnCard';

export default function FlashcardScreen() {
  const navigation = useNavigation();
  const { theme, mode } = useRoute<RouteProp<RootStackParamList, 'Flashcard'>>().params;
  const isReview = mode === 'review';
  const isWeak = mode === 'weak';
  const insets = useSafeAreaInsets();
  const width = Math.min(useWindowDimensions().width, MAX_WIDTH) - GUTTER * 2;
  const { colors: c } = useTheme();
  const { t, lang } = useLang();
  const chrome = useChrome();
  const { updateVocabMastery, getDueVocabIds, completeVocabReview, vocabMastery } = useProgressStore();
  const reversed = useSettingsStore((st) => st.cardDirection) === 'tr_en_to_ku';
  const { vocabThemes, getVocabByTheme, getVocabById } = useTrackContent();
  // The queue is snapshotted once at mount: answering pushes a word's next
  // review into the future, which would otherwise shrink the list mid-session.
  const words = useMemo(() => {
    const byId = (ids: string[]) => ids.map((id) => getVocabById(id)).filter((w): w is VocabWord => !!w);
    if (isReview) return byId(getDueVocabIds());
    if (isWeak) return byId(selectWeakVocabIds(vocabMastery));
    return theme ? getVocabByTheme(theme) : [];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isReview, isWeak, theme]);

  const [queue, setQueue] = useState<VocabWord[]>(() => words);
  const [failedIds, setFailedIds] = useState<Set<string>>(() => new Set());
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useState(0);
  const [result, setResult] = useState<{ xp: number; rewards: Reward[] } | null>(null);
  // One answer per card: a button tap during the swipe-away animation (or a
  // double tap) must not process the same card twice or skip the next one.
  const busy = useRef(false);
  // Cards in this session that were real reviews (new to the deck or due).
  const counted = useRef(0);
  const finished = useRef(false);
  useEffect(() => { busy.current = false; }, [index]);

  const flip = () => {
    playSound('click');
    haptics.light();
    setFlipped((f) => !f);
  };

  /** Record the learner's verdict for the current card and move on. */
  const answer = (knows: boolean) => {
    const current = queue[index];
    if (!current) return;
    playSound('click');
    const missedThisSession = failedIds.has(current.id);
    if (knows) {
      // A card missed earlier in this session was just shown with its answer, so
      // "I know it" now is not evidence of memory: it stays at its reset level.
      if (!missedThisSession) {
        if (updateVocabMastery(current.id, true).counted) counted.current += 1;
        setKnown((n) => n + 1);
      }
      haptics.success();
    } else {
      const { counted: isReal } = updateVocabMastery(current.id, false);
      if (isReal && !missedThisSession) counted.current += 1;
      setFailedIds((prev) => new Set(prev).add(current.id));
      setQueue((prev) => [...prev, current]);
      haptics.light();
    }

    setFlipped(false);
    if (!knows || index < queue.length - 1) {
      setIndex((i) => i + 1);
      return;
    }
    if (finished.current) return;
    finished.current = true;
    playSound('success');
    // XP only when the session contained real reviews (new or due words), so
    // re-running a deck that is not due cannot farm XP.
    const outcome = completeVocabReview(counted.current > 0 ? 10 : 0);
    setResult({ xp: outcome.xpAwarded, rewards: rewardsOf(outcome) });
  };

  /** One answer per card. False when it already has one. */
  const claim = () => {
    if (busy.current) return false;
    busy.current = true;
    return true;
  };
  const decide = (knows: boolean) => { if (claim()) answer(knows); };
  /** A card stopped on its way out answers nothing. */
  const onSwiped = (knows: boolean, gone: boolean) => {
    if (gone) answer(knows);
    else busy.current = false;
  };

  const leave = () => navigation.goBack();
  const bar = <SystemBar />;

  if (words.length === 0) {
    return (
      <View style={[s.page, { backgroundColor: c.wall }]}>
        {bar}
        <TopBar onExit={leave} />
        <EmptyState
          motif={isReview || isWeak ? 'star' : 'chest'}
          titleKu={isReview || isWeak ? chrome.reviewDoneTitle : chrome.noWordsTitle}
          title={isReview ? t.cards.dueEmptyTitle : isWeak ? t.cards.weakEmptyTitle : t.cards.emptyTitle}
          message={isReview ? t.cards.dueEmptyMessage : isWeak ? t.cards.weakEmptyMessage : t.cards.emptyMessage}
          actionLabel={t.common.goBack}
          onAction={leave}
        />
      </View>
    );
  }

  if (result) {
    return (
      <View key="result" style={[s.page, { backgroundColor: c.wall }]}>
        {bar}
        <TopBar onExit={leave} />
        <ScrollView contentContainerStyle={s.result} showsVerticalScrollIndicator={false}>
          <Txt v="title" accessibilityRole="header">{chrome.reviewDoneTitle ? sentence(chrome.reviewDoneTitle) : t.cards.doneTitle}</Txt>
          {chrome.reviewDoneTitle ? <Txt v="strong">{t.cards.doneTitle}</Txt> : null}
          <Txt color={c.ink2} style={s.summary}>{t.cards.summary(known, words.length)}</Txt>
          {result.xp > 0 && <Txt v="strong">{t.lesson.xp(result.xp)}</Txt>}
          <Meter value={known / words.length} style={s.known} />
          <View style={s.rewards}><Rewards rewards={result.rewards} /></View>
        </ScrollView>
        <View style={[s.foot, { paddingBottom: insets.bottom + 14 }]}><Btn label={t.common.done} onPress={leave} /></View>
      </View>
    );
  }

  const faceOf = (word: VocabWord) => {
    const position = Math.max(0, vocabThemes.findIndex((x2) => x2.id === word.theme));
    return { word, reversed, motif: THEME_MOTIF[word.theme] ?? unitMotif(position), dyes: palette(position) };
  };
  const word = queue[index];
  const after = queue[index + 1];
  const face = faceOf(word);
  const question = reversed ? vocabGloss(word, lang) : word.wordKu;
  const reply = reversed ? word.wordKu : vocabGloss(word, lang);

  return (
    <View style={[s.page, { backgroundColor: c.wall }]}>
      {bar}
      <TopBar onExit={leave} right={<Txt v="smallStrong" color={c.ink2} style={s.count}>{`${index + 1}/${queue.length}`}</Txt>}>
        <Thread value={index / queue.length} label={t.cards.cardOf(index + 1, queue.length)} />
      </TopBar>

      <View style={s.table}>
        <SwipeCard
          key={`${index}-${word.id}`}
          width={width}
          under={after && after !== word && <Card {...faceOf(after)} side="front" />}
          right={t.cards.know}
          left={t.cards.still}
          claim={claim}
          onSwiped={onSwiped}
        >
          <TurnCard
            front={<Card {...face} side="front" />}
            back={<Card {...face} side="back" />}
            turned={flipped}
            onTurn={flip}
            accessibilityLabel={flipped ? `${question}. ${reply}` : question}
            accessibilityHint={t.cards.flipHint}
          />
        </SwipeCard>
      </View>

      {/* Same place, same height, before and after the flip: the thumb never has to look for them. */}
      <View style={[s.foot, s.buttons, { paddingBottom: insets.bottom + 14 }]}>
        {flipped ? (
          <>
            <Btn label={t.cards.still} kind="outline" onPress={() => decide(false)} style={s.page} feel="none" />
            <Btn label={t.cards.know} kind="solid" color={c.right} textColor={c.onVerdict} onPress={() => decide(true)} style={s.page} feel="none" />
          </>
        ) : <Btn label={reversed ? t.cards.showKurdish : t.cards.showMeaning} onPress={flip} style={s.page} feel="none" />}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1 },
  count: { paddingRight: 10, paddingLeft: 12 },
  table: { flex: 1, alignItems: 'center', marginTop: 8 },
  foot: { paddingHorizontal: GUTTER, paddingTop: 14, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  buttons: { flexDirection: 'row', gap: 10 },
  result: { paddingHorizontal: GUTTER, paddingTop: 12, paddingBottom: 20, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  summary: { marginTop: 8 },
  known: { width: '100%', height: 8, marginTop: 14 },
  rewards: { marginTop: 22 },
});
