import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FONT, GUTTER, MAX_WIDTH, RAPID_FIRE_MIN_RIGHT } from '../theme';
import { useColors } from '../theme/themeContext';
import { useLang } from '../i18n/LanguageProvider';
import { vocabGloss } from '../i18n/content';
import { announce } from '../hooks/useAnnounce';
import { useChrome } from '../hooks/useChrome';
import { useTrackContent } from '../hooks/useTrackContent';
import { palette } from '../kilim/palettes';
import { RootStackParamList } from '../navigation/AppNavigator';
import { RapidFireResult, selectWeakVocabIds, useProgressStore } from '../stores/progressStore';
import { haptics } from '../utils/haptics';
import { playSound } from '../utils/sounds';
import Flame from '../components/kilim/Flame';
import Motif from '../components/kilim/Motif';
import { ROUND_LIMIT_SECONDS, Round, START_SECONDS, UNTIMED_CARDS } from '../components/marathon/round';
import { useMarathon } from '../components/marathon/useMarathon';
import { useScreenReader } from '../components/marathon/useScreenReader';
import Btn from '../components/ui/Btn';
import EmptyState from '../components/ui/EmptyState';
import Icon from '../components/ui/Icon';
import Ku, { sentence } from '../components/ui/Ku';
import Rewards, { rewardsOf } from '../components/ui/Rewards';
import Row from '../components/ui/Row';
import SystemBar from '../components/ui/SystemBar';
import Thread from '../components/ui/Thread';
import TopBar from '../components/ui/TopBar';
import Txt from '../components/ui/Txt';
import Word from '../components/ui/Word';
import SwipeCard from '../components/words/SwipeCard';

/** Missed words listed at the end; the rest are only counted. */
const SHOWN = 5;

export default function RapidFireScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const width = Math.min(useWindowDimensions().width, MAX_WIDTH) - GUTTER * 2;
  const c = useColors();
  const { t, lang } = useLang();
  const chrome = useChrome();
  const { vocabulary } = useTrackContent();
  const addWordToDeck = useProgressStore((st) => st.addWordToDeck);
  const vocabMastery = useProgressStore((st) => st.vocabMastery);
  // Hearing a card takes longer than the clock allows.
  const listening = useScreenReader();
  const [result, setResult] = useState<RapidFireResult | null>(null);
  /** How the last card was called. Told beside the cards and not on one, or it would seem to be about the new word. */
  const [last, setLast] = useState<'right' | 'wrong' | null>(null);

  const read = ({ card }: Round) => `${t.rapid.question} ${card.word.wordKu}. ${card.candidateMeaning}`;
  const game = useMarathon({
    onStep: (next, previous) => {
      if (next.asked === previous.asked) {
        // Back from a correction or a pause.
        if (next.phase === 'asking' && previous.phase !== 'asking') announce(read(next));
        return;
      }
      const right = next.right > previous.right;
      setLast(right ? 'right' : 'wrong');
      if (right) { haptics.light(); playSound('click'); } else { haptics.error(); playSound('wrong'); }
      const verdict = right ? t.feedback.correct : t.feedback.wrong;
      if (next.phase === 'asking') announce(`${verdict}. ${read(next)}`);
      if (next.phase === 'correcting') announce(`${verdict}. ${next.card.word.wordKu}: ${vocabGloss(next.card.word, lang)}`);
    },
    onOver: (_, saved) => {
      if (saved.counted || saved.isNewBest) { playSound('success'); haptics.success(); }
      setResult(saved);
    },
  });
  const { round } = game;

  // One answer per card: it stays locked until the next one is on the table.
  const busy = useRef(false);
  const card = round?.card;
  useEffect(() => { busy.current = false; }, [card]);
  const claim = () => {
    if (busy.current) return false;
    busy.current = true;
    return true;
  };

  const start = (timed: boolean) => {
    setResult(null);
    setLast(null);
    announce(read(game.start(timed)));
  };

  // The missed words that still want practice. One that is new to the deck is not
  // weak, because it was never reviewed; once known again neither is true.
  const weak = useMemo(() => new Set(selectWeakVocabIds(vocabMastery)), [vocabMastery]);
  const missed = round?.missed ?? [];
  const toPractise = missed.filter(({ id }) => weak.has(id) || !vocabMastery[id]?.lastReviewedAt);
  const practise = () => {
    toPractise.forEach((word) => addWordToDeck(word.id));
    navigation.navigate('Flashcard', { mode: toPractise.every((word) => weak.has(word.id)) ? 'weak' : 'review' });
  };

  // A round left halfway was still played: useMarathon saves it on the way out.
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

  if (round && round.phase !== 'over') {
    const { timed, left, phase, right } = round;
    const urgent = timed && left <= 5;
    const told = last === 'wrong' ? c.wrongInk : c.rightInk;
    const card = round.card;
    const at = `${Math.min(UNTIMED_CARDS, round.asked + (phase === 'correcting' ? 0 : 1))}/${UNTIMED_CARDS}`;
    return (
      // Keyed, so nothing here is made out of the Start page: Android would keep that button's width for the first of these two.
      <View key="round" style={[s.page, { backgroundColor: c.wall }]}>
        {bar}
        <TopBar onExit={leave} right={<Txt v="strong" color={urgent ? c.wrongInk : c.ink} style={s.clock} importantForAccessibility="no" accessibilityElementsHidden>{timed ? t.rapid.seconds(left) : at}</Txt>}>
          {timed
            // A fuse: the thread burns down towards the start.
            ? <Thread value={left / START_SECONDS} duration={1000} color={urgent ? c.wrong : c.ink} label={t.rapid.secondsA11y(left)} end={<Flame size={30} />} />
            : <Thread value={round.asked / UNTIMED_CARDS} label={t.cards.cardOf(round.asked, UNTIMED_CARDS)} />}
        </TopBar>

        {phase === 'paused' ? (
          <View style={s.pause}>
            <Txt v="heading" center accessibilityRole="header">{t.rapid.paused}</Txt>
            <Txt color={c.ink2} center>{t.rapid.pausedMessage}</Txt>
          </View>
        ) : (
          <View style={s.table}>
            {phase === 'correcting' ? (
              <View style={[s.card, { width, backgroundColor: c.wrongWash, borderColor: c.wrongWash }]} accessible accessibilityLabel={`${card.word.wordKu}: ${vocabGloss(card.word, lang)}`}>
                <Txt color={c.wrongInk} center>{t.rapid.means}</Txt>
                <View style={s.pair}>
                  <Word center>{card.word.wordKu}</Word>
                  <Txt v="lead" center style={s.meaning}>{vocabGloss(card.word, lang)}</Txt>
                </View>
              </View>
            ) : (
              <SwipeCard
                key={round.asked}
                width={width}
                right={t.rapid.right}
                left={t.rapid.wrong}
                claim={claim}
                onSwiped={(saysRight, gone) => { if (gone) game.answer(saysRight); else busy.current = false; }}
              >
                <View style={[s.card, { backgroundColor: c.raised, borderColor: c.line }]} accessible accessibilityLabel={read(round)}>
                  <Txt color={c.ink2} center>{t.rapid.question}</Txt>
                  <View style={s.pair}>
                    <Word center>{card.word.wordKu}</Word>
                    <Txt v="lead" center style={s.meaning}>{card.candidateMeaning}</Txt>
                  </View>
                </View>
              </SwipeCard>
            )}
          </View>
        )}

        <View style={s.tally}>
          {last && <Icon name={last === 'right' ? 'check' : 'close'} color={told} size={18} weight={3} />}
          <Txt v="smallStrong" color={told} style={s.page}>{!last ? '' : timed ? (last === 'right' ? t.rapid.won : t.rapid.lost) : last === 'right' ? t.feedback.correct : t.feedback.wrong}</Txt>
          <Txt v="smallStrong">{t.rapid.tally(right)}</Txt>
        </View>
        <View style={[s.foot, s.buttons, { paddingBottom: insets.bottom + 14 }]}>
          {phase === 'asking' ? (
            <>
              <Btn key="wrong" label={t.rapid.wrong} kind="solid" color={c.wrong} textColor={c.onVerdict} onPress={() => { if (claim()) game.answer(false); }} style={s.call} feel="none" />
              <Btn key="right" label={t.rapid.right} kind="solid" color={c.right} textColor={c.onVerdict} onPress={() => { if (claim()) game.answer(true); }} style={s.call} feel="none" />
            </>
          ) : <Btn key="on" label={t.common.continue} onPress={game.next} style={s.call} />}
        </View>
      </View>
    );
  }

  const over = round !== null && result !== null;
  const right = round?.right ?? 0;
  // The taught line says that the time is up, so it stands only over a round that ended that way.
  const ku = !over ? chrome.rapidFireTitle : round.ending === 'time' ? chrome.timeUpTitle : '';
  const plain = !over ? t.rapid.title : round.ending === 'time' ? t.rapid.timeUp : t.rapid.roundDone;
  return (
    <View style={[s.page, { backgroundColor: c.wall }]}>
      {bar}
      <TopBar onExit={leave} />
      <ScrollView contentContainerStyle={s.words} showsVerticalScrollIndicator={false}>
        {over ? (
          <View accessible accessibilityLabel={`${right} ${t.rapid.answers(right)}`}>
            <Txt style={[s.final, { color: c.ink }]} maxFontSizeMultiplier={1}>{right}</Txt>
            <Txt v="lead">{t.rapid.answers(right)}</Txt>
          </View>
        ) : <Motif name="flame" palette={palette(7)} width={156} />}
        <Ku max="title" style={s.title} accessibilityRole="header">{ku ? sentence(ku) : plain}</Ku>
        {ku ? <Txt v="strong">{plain}</Txt> : null}
        {over ? (
          <>
            {result.best > 0 && <Txt color={c.ink2} style={s.rules}>{result.isNewBest ? t.rapid.newBest : t.rapid.best(result.best)}</Txt>}
            {result.xpAwarded > 0 && <Txt v="strong">{t.lesson.xp(result.xpAwarded)}</Txt>}
            {!result.counted && <Txt color={c.ink2}>{t.rapid.notCounted(RAPID_FIRE_MIN_RIGHT)}</Txt>}
            <View style={s.rewards}><Rewards rewards={rewardsOf(result)} /></View>
            {missed.length > 0 && (
              <View style={s.missed}>
                <Txt v="strong">{t.lesson.missedTitle}</Txt>
                {missed.slice(0, SHOWN).map((word) => (
                  <View key={word.id} style={[s.miss, { borderTopColor: c.line }]} accessible>
                    <Txt v="strong" style={s.page}>{word.wordKu}</Txt>
                    <Txt color={c.ink2} style={s.page}>{vocabGloss(word, lang)}</Txt>
                  </View>
                ))}
                {missed.length > SHOWN && <Txt v="small" color={c.ink2}>{t.lesson.more(missed.length - SHOWN)}</Txt>}
                {toPractise.length > 0 && <Row boxed title={t.rapid.practiceMissed} onPress={practise} accessibilityLabel={t.rapid.practiceMissed} />}
              </View>
            )}
          </>
        ) : (
          <>
            <Txt color={c.ink2} style={s.rules}>{t.rapid.rules(START_SECONDS, ROUND_LIMIT_SECONDS)}</Txt>
            <Txt color={c.ink2} style={s.asks}>{game.toppedUp ? t.rapid.askedMixed : t.rapid.askedMet(game.met)}</Txt>
            {game.best > 0 && <Txt v="strong">{t.rapid.best(game.best)}</Txt>}
          </>
        )}
      </ScrollView>
      <View style={[s.foot, { paddingBottom: insets.bottom + 14 }]}>
        {over
          // The same kind of round again; the clock is chosen on the first page.
          ? <><Btn label={t.rapid.again} onPress={() => start(round.timed)} /><Btn label={t.common.done} kind="outline" onPress={leave} /></>
          : <><Btn label={listening ? t.rapid.startUntimed : t.rapid.start} onPress={() => start(!listening)} />{!listening && <Btn label={t.rapid.startUntimed} kind="outline" onPress={() => start(false)} />}</>}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1 },
  clock: { minWidth: 48, textAlign: 'right', marginLeft: 18, marginRight: 10 },
  table: { flex: 1, alignItems: 'center', marginTop: 8 },
  pause: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: GUTTER * 2 },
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
  rules: { marginTop: 8, marginBottom: 10 },
  asks: { marginBottom: 14 },
  rewards: { marginTop: 8 },
  missed: { gap: 8, marginTop: 14 },
  miss: { flexDirection: 'row', gap: 12, borderTopWidth: 1, paddingTop: 10, paddingBottom: 4 },
});
