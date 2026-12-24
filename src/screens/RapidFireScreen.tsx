import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FONT, GUTTER, MAX_WIDTH } from '../theme';
import { useTheme } from '../theme/themeContext';
import { useLang } from '../i18n/LanguageProvider';
import { useChrome } from '../hooks/useChrome';
import { useTrackContent } from '../hooks/useTrackContent';
import { palette } from '../kilim/palettes';
import { RAPID_FIRE_HIGHSCORE_KEY, useProgressStore } from '../stores/progressStore';
import { haptics } from '../utils/haptics';
import { CardState, makeRapidFireCard } from '../utils/rapidFire';
import { playSound } from '../utils/sounds';
import Flame from '../components/kilim/Flame';
import Motif from '../components/kilim/Motif';
import Btn from '../components/ui/Btn';
import EmptyState from '../components/ui/EmptyState';
import Icon from '../components/ui/Icon';
import Ku, { sentence } from '../components/ui/Ku';
import Rewards, { Reward } from '../components/ui/Rewards';
import SystemBar from '../components/ui/SystemBar';
import Thread from '../components/ui/Thread';
import TopBar from '../components/ui/TopBar';
import Txt from '../components/ui/Txt';
import Word from '../components/ui/Word';
import SwipeCard from '../components/words/SwipeCard';

const GAME_SECONDS = 30;

export default function RapidFireScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const width = Math.min(useWindowDimensions().width, MAX_WIDTH) - GUTTER * 2;
  const { colors: c } = useTheme();
  const { t, lang } = useLang();
  const chrome = useChrome();
  const { vocabulary } = useTrackContent();
  const recordRapidFire = useProgressStore((st) => st.recordRapidFire);

  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [isBest, setIsBest] = useState(false);
  const [timeLeft, setTimeLeft] = useState(GAME_SECONDS);
  const [game, setGame] = useState<'idle' | 'playing' | 'over'>('idle');
  const [card, setCard] = useState<(CardState & { deal: number }) | null>(null);
  /** How the last card was called. Told beside the cards and not on one, or it would seem to be about the new word. */
  const [last, setLast] = useState<'right' | 'wrong' | null>(null);
  const [rewards, setRewards] = useState<Reward[]>([]);

  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  // Refs mirror state for the swipe/timer callbacks, which can fire after the
  // render they were created in (e.g. a fling finishing right as time runs out).
  const gameRef = useRef<'idle' | 'playing' | 'over'>('idle');
  const timeRef = useRef(GAME_SECONDS);
  const comboRef = useRef(0);
  const maxComboRef = useRef(0);
  const bestRef = useRef(0);
  const busy = useRef(false);

  useEffect(() => {
    AsyncStorage.getItem(RAPID_FIRE_HIGHSCORE_KEY)
      .then((raw) => {
        const parsed = raw ? parseInt(raw, 10) : 0;
        if (Number.isFinite(parsed) && parsed > bestRef.current) { bestRef.current = parsed; setBest(parsed); }
      })
      .catch(() => {});
  }, []);

  const setTime = (value: number) => { timeRef.current = value; setTimeLeft(value); };

  const endGame = useCallback(() => {
    if (gameRef.current !== 'playing') return;
    gameRef.current = 'over';
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    setTime(0);
    setGame('over');
    playSound('success');
    haptics.success();
    const { newBadgeIds } = recordRapidFire(maxComboRef.current);
    setRewards(newBadgeIds.map((badgeId) => ({ kind: 'badge', badgeId })));
  }, [recordRapidFire]);

  const deal = () => setCard((prev) => ({ ...makeRapidFireCard(lang, vocabulary), deal: (prev?.deal ?? 0) + 1 }));
  // One answer per card: it stays locked until the next one is on the table.
  useEffect(() => { busy.current = false; }, [card]);
  // The next card arrives far from the button in focus, so it is also read out.
  const spoken = card ? `${t.rapid.question} ${card.word.wordKu}. ${card.candidateMeaning}` : '';
  useEffect(() => { if (spoken) AccessibilityInfo.announceForAccessibility(spoken); }, [spoken, card?.deal]);

  const start = () => {
    comboRef.current = 0;
    maxComboRef.current = 0;
    setScore(0);
    setIsBest(false);
    setLast(null);
    setTime(GAME_SECONDS);
    setRewards([]);
    deal();
    gameRef.current = 'playing';
    setGame('playing');
  };

  // Countdown
  useEffect(() => {
    if (game !== 'playing') return;
    timer.current = setInterval(() => {
      const next = timeRef.current - 1;
      if (next <= 0) endGame();
      else setTime(next);
    }, 1000);
    return () => {
      if (timer.current) clearInterval(timer.current);
      timer.current = null;
    };
  }, [game, endGame]);

  // Leaving the screen mid-game stops everything.
  useEffect(() => () => {
    gameRef.current = 'over';
    if (timer.current) clearInterval(timer.current);
  }, []);

  // Keep the best score once the final one is known.
  useEffect(() => {
    if (game !== 'over' || score <= bestRef.current) return;
    bestRef.current = score;
    setBest(score);
    setIsBest(true);
    AsyncStorage.setItem(RAPID_FIRE_HIGHSCORE_KEY, String(score)).catch(() => {});
  }, [game, score]);

  const decide = (saysRight: boolean) => {
    // A fling can finish after the clock ran out: it must not change the result.
    if (!card || gameRef.current !== 'playing') return;
    const correct = saysRight === card.isCandidateCorrect;
    setLast(correct ? 'right' : 'wrong');

    if (correct) {
      setScore((n) => n + 1);
      comboRef.current += 1;
      maxComboRef.current = Math.max(maxComboRef.current, comboRef.current);
      setTime(Math.min(GAME_SECONDS, timeRef.current + 1));
      haptics.light();
      playSound('click');
    } else {
      comboRef.current = 0;
      haptics.error();
      playSound('wrong');
      const next = timeRef.current - 2;
      if (next <= 0) { endGame(); return; }
      setTime(next);
    }
    deal();
  };

  const claim = () => {
    if (busy.current) return false;
    busy.current = true;
    return true;
  };
  const call = (saysRight: boolean) => { if (claim()) decide(saysRight); };
  const onSwiped = (saysRight: boolean, gone: boolean) => {
    if (gone) decide(saysRight);
    else busy.current = false;
  };

  const leave = () => navigation.goBack();
  const bar = <SystemBar />;

  if (vocabulary.length === 0) {
    return (
      <View style={[s.page, { backgroundColor: c.wall }]}>
        {bar}
        <TopBar onExit={leave} />
        <EmptyState titleKu={chrome.noWordsTitle} title={t.cards.emptyTitle} message={t.cards.emptyMessage} actionLabel={t.common.goBack} onAction={leave} />
      </View>
    );
  }

  if (game === 'playing' && card) {
    const urgent = timeLeft <= 5;
    const told = last === 'wrong' ? c.wrongInk : c.rightInk;
    return (
      // Keyed, so nothing here is made out of the Start page: Android would keep that button's width for the first of these two.
      <View key="round" style={[s.page, { backgroundColor: c.wall }]}>
        {bar}
        <TopBar onExit={leave} right={<Txt v="strong" color={urgent ? c.wrongInk : c.ink} style={s.clock} importantForAccessibility="no" accessibilityElementsHidden>{t.rapid.seconds(timeLeft)}</Txt>}>
          {/* A fuse: the thread burns down towards the start. */}
          <Thread value={timeLeft / GAME_SECONDS} duration={1000} color={urgent ? c.wrong : c.ink} label={t.rapid.secondsA11y(timeLeft)} end={<Flame size={30} />} />
        </TopBar>
        <View style={s.table}>
          <SwipeCard key={card.deal} width={width} right={t.rapid.right} left={t.rapid.wrong} claim={claim} onSwiped={onSwiped}>
            <View style={[s.card, { backgroundColor: c.raised, borderColor: c.line }]} accessible accessibilityLabel={spoken}>
              <Txt color={c.ink2} center>{t.rapid.question}</Txt>
              <View style={s.pair}>
                <Word center>{card.word.wordKu}</Word>
                <Txt v="lead" center style={s.meaning}>{card.candidateMeaning}</Txt>
              </View>
            </View>
          </SwipeCard>
        </View>
        <View style={s.tally}>
          {last && <Icon name={last === 'right' ? 'check' : 'close'} color={told} size={18} weight={3} />}
          <Txt v="smallStrong" color={told} style={s.page}>{last === 'right' ? t.rapid.won : last === 'wrong' ? t.rapid.lost : ''}</Txt>
          <Txt v="smallStrong">{t.rapid.tally(score)}</Txt>
        </View>
        <View style={[s.foot, s.buttons, { paddingBottom: insets.bottom + 14 }]}>
          <Btn label={t.rapid.wrong} kind="solid" color={c.wrong} textColor={c.onVerdict} onPress={() => call(false)} style={s.call} feel="none" />
          <Btn label={t.rapid.right} kind="solid" color={c.right} textColor={c.onVerdict} onPress={() => call(true)} style={s.call} feel="none" />
        </View>
      </View>
    );
  }

  const over = game === 'over';
  const ku = over ? chrome.timeUpTitle : chrome.rapidFireTitle;
  const plain = over ? t.rapid.timeUp : t.rapid.title;
  return (
    <View style={[s.page, { backgroundColor: c.wall }]}>
      {bar}
      <TopBar onExit={leave} />
      <ScrollView contentContainerStyle={s.words} showsVerticalScrollIndicator={false}>
        {over ? (
          <View accessible accessibilityLabel={`${score} ${t.rapid.answers(score)}`}>
            <Txt style={[s.final, { color: c.ink }]} maxFontSizeMultiplier={1}>{score}</Txt>
            <Txt v="lead">{t.rapid.answers(score)}</Txt>
          </View>
        ) : <Motif name="flame" palette={palette(7)} width={156} />}
        <Ku max="title" style={s.title} accessibilityRole="header">{ku ? sentence(ku) : plain}</Ku>
        {ku ? <Txt v="strong">{plain}</Txt> : null}
        {!over || best > 0 ? <Txt color={c.ink2} style={s.rules}>{!over ? t.rapid.rules : isBest ? t.rapid.newBest : t.rapid.best(best)}</Txt> : null}
        {!over && best > 0 && <Txt v="strong">{t.rapid.best(best)}</Txt>}
        {over && <View style={s.rewards}><Rewards rewards={rewards} /></View>}
      </ScrollView>
      <View style={[s.foot, { paddingBottom: insets.bottom + 14 }]}>
        <Btn label={over ? t.rapid.again : t.rapid.start} onPress={start} />
        {over && <Btn label={t.common.done} kind="outline" onPress={leave} />}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1 },
  clock: { minWidth: 48, textAlign: 'right', marginLeft: 18, marginRight: 10 },
  table: { flex: 1, alignItems: 'center', marginTop: 8 },
  card: { flex: 1, borderWidth: 1.5, paddingHorizontal: 20, paddingVertical: 20 },
  pair: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  meaning: { fontSize: 26, lineHeight: 36, marginTop: 10 },
  tally: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40, paddingHorizontal: GUTTER, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  foot: { paddingHorizontal: GUTTER, paddingTop: 14, gap: 10, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  buttons: { flexDirection: 'row', paddingTop: 0 },
  call: { flex: 1, minHeight: 72 },
  words: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: GUTTER, paddingBottom: 20, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  final: { fontFamily: FONT.kilim, fontSize: 132, lineHeight: 150, includeFontPadding: false },
  title: { marginTop: 16 },
  rules: { marginTop: 8, marginBottom: 14 },
  rewards: { marginTop: 8 },
});
