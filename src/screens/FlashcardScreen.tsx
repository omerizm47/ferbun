import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { RouteProp, useNavigation, usePreventRemove, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GUTTER, MAX_WIDTH } from '../theme';
import { useColors } from '../theme/themeContext';
import { useT } from '../i18n/LanguageProvider';
import { VocabWord } from '../data/types';
import { announce } from '../hooks/useAnnounce';
import { useChrome } from '../hooks/useChrome';
import { useTrackContent } from '../hooks/useTrackContent';
import { THEME_MOTIF, unitMotif } from '../kilim/motifs';
import { palette } from '../kilim/palettes';
import { RootStackParamList } from '../navigation/AppNavigator';
import { ReviewResult, useProgressStore } from '../stores/progressStore';
import { useSettingsStore } from '../stores/settingsStore';
import { haptics } from '../utils/haptics';
import { playSound, stopWord } from '../utils/sounds';
import { DeckRequest, FlashcardSession, dealDeck, rateCard, reviewWords, startSession } from '../components/flashcards/session';
import Btn from '../components/ui/Btn';
import EmptyState from '../components/ui/EmptyState';
import Icon from '../components/ui/Icon';
import { sentence } from '../components/ui/Ku';
import Meter from '../components/ui/Meter';
import Press from '../components/ui/Press';
import Rewards, { rewardsOf } from '../components/ui/Rewards';
import SystemBar from '../components/ui/SystemBar';
import Thread from '../components/ui/Thread';
import TopBar from '../components/ui/TopBar';
import Txt from '../components/ui/Txt';
import ListenButton from '../components/vocab/ListenButton';
import { useWordFacts } from '../components/vocab/useWordFacts';
import Card, { smallPrint } from '../components/words/Card';
import SwipeCard from '../components/words/SwipeCard';
import TurnCard from '../components/words/TurnCard';

/** A tapped reminder can ask for another deck while this page is open, and then only changes its params. */
export default function FlashcardScreen() {
  const { params } = useRoute<RouteProp<RootStackParamList, 'Flashcard'>>();
  return <Deck key={[params.theme, params.mode, params.vocabId].join('|')} request={params} />;
}

/** The second tap of a double tap comes within this. */
const DOUBLE_TAP_MS = 300;

function Deck({ request }: { request: DeckRequest }) {
  const { mode } = request;
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const width = Math.min(useWindowDimensions().width, MAX_WIDTH) - GUTTER * 2;
  const c = useColors();
  const t = useT();
  const chrome = useChrome();
  const content = useTrackContent();
  const factsOf = useWordFacts();
  const reversed = useSettingsStore((st) => st.cardDirection) === 'tr_en_to_ku';
  const startVocabReview = useProgressStore((st) => st.startVocabReview);
  const updateVocabMastery = useProgressStore((st) => st.updateVocabMastery);
  const undoVocabAnswer = useProgressStore((st) => st.undoVocabAnswer);
  const completeVocabReview = useProgressStore((st) => st.completeVocabReview);

  // The deck is dealt once: answering pushes a word's next review into the
  // future, which would otherwise shrink the list mid-session.
  const deal = (from: DeckRequest, seen?: ReadonlySet<string>) => startSession(dealDeck(from, content, useProgressStore.getState().vocabMastery, seen));
  const [session, setSession] = useState<FlashcardSession>(() => deal(request));
  /** The session before the last answer, while that answer can still be taken back. */
  const [before, setBefore] = useState<FlashcardSession | null>(null);
  const [turned, setTurned] = useState(false);
  // Once the answer has been looked at the card can be rated, also after turning it back.
  const [seen, setSeen] = useState(false);
  const [outcome, setOutcome] = useState<{ result: ReviewResult; leftEarly: boolean; waiting: number } | null>(null);
  /** Every word answered since the page was opened, over all its rounds. */
  const answered = useRef(new Set<string>());

  // One answer per card: a button tapped during the swipe-away animation (or a
  // double tap) must not rate the same card twice or skip the next one.
  const busy = useRef(false);
  const claim = () => {
    if (busy.current) return false;
    busy.current = true;
    return true;
  };
  useEffect(() => { busy.current = false; }, [session]);
  // The button that shows the answer and the two that rate it stand in the same
  // place, and the second tap of a double tap must not rate a card nobody has read.
  const swappedAt = useRef(0);
  const settled = () => Date.now() - swappedAt.current >= DOUBLE_TAP_MS;

  // Every answer is saved and paid as it is given. This only closes the round
  // when the page goes away in some other way than through its own buttons.
  const finished = useRef(false);
  useEffect(() => {
    startVocabReview();
    return () => { if (!finished.current) completeVocabReview({ leftEarly: true }); };
  }, [startVocabReview, completeVocabReview]);

  const finish = (leftEarly: boolean): ReviewResult | null => {
    if (finished.current) return null;
    finished.current = true;
    const result = completeVocabReview({ leftEarly });
    // A round left early closes the page, unless it has something to tell.
    if (leftEarly && rewardsOf(result).length === 0) return result;
    const waiting = mode ? reviewWords(mode, content, useProgressStore.getState().vocabMastery, answered.current).length : 0;
    playSound('success');
    setBefore(null);
    setOutcome({ result, leftEarly, waiting });
    return result;
  };
  usePreventRemove(session.index > 0 && !outcome, ({ data: { action } }) => {
    const result = finish(true);
    // Whatever leads somewhere else (a tapped reminder) goes ahead all the same.
    if (!result || rewardsOf(result).length === 0 || (action.type !== 'GO_BACK' && action.type !== 'POP')) navigation.dispatch(action);
  });

  const goOn = () => {
    startVocabReview();
    finished.current = false;
    setSession(deal({ mode }, answered.current));
    setTurned(false);
    setSeen(false);
    setOutcome(null);
  };

  const spoken = (word: VocabWord, side: 'front' | 'back') => {
    const facts = factsOf(word);
    const pair = reversed ? [facts.gloss, word.wordKu] : [word.wordKu, facts.gloss];
    return [side === 'back' ? pair.join(': ') : pair[0], ...smallPrint(facts, side, reversed), ...(side === 'back' ? [facts.example?.ku, facts.example?.gloss, facts.awaitingReview && t.words.unconfirmed] : [])].filter(Boolean).join('. ');
  };

  const turn = () => {
    playSound('click');
    haptics.light();
    if (!turned) announce(spoken(session.queue[session.index], 'back'));
    if (!seen) swappedAt.current = Date.now();
    setTurned(!turned);
    setSeen(true);
  };

  /** Record the learner's verdict for the current card and move on. */
  const answer = (knows: boolean) => {
    const word = session.queue[session.index];
    updateVocabMastery(word.id, knows);
    answered.current.add(word.id);
    // A word still being read would silence the sound of the answer.
    stopWord();
    playSound('click');
    if (knows) haptics.success(); else haptics.light();
    const next = rateCard(session, knows);
    const following = next.queue[next.index];
    swappedAt.current = Date.now();
    setBefore(session);
    setSession(next);
    setTurned(false);
    setSeen(false);
    if (following) announce(spoken(following, 'front'));
    else finish(false);
  };

  const undo = () => {
    if (!before || !claim()) return;
    undoVocabAnswer();
    haptics.selection();
    const { wordKu, id } = before.queue[before.index];
    if (![...before.known, ...before.missed].includes(id)) answered.current.delete(id);
    announce(t.cards.undone(wordKu));
    setSession(before);
    setBefore(null);
    // Its answer has been looked at, so it can be rated again right away.
    setTurned(true);
    setSeen(true);
  };

  const leave = () => navigation.goBack();
  const bar = <SystemBar />;

  if (session.queue.length === 0) {
    return (
      <View style={[s.page, { backgroundColor: c.wall }]}>
        {bar}
        <TopBar onExit={leave} />
        <EmptyState
          motif={mode ? 'star' : 'chest'}
          titleKu={mode ? chrome.reviewDoneTitle : chrome.noWordsTitle}
          title={mode === 'review' ? t.cards.dueEmptyTitle : mode === 'weak' ? t.cards.weakEmptyTitle : t.cards.emptyTitle}
          message={mode === 'review' ? t.cards.dueEmptyMessage : mode === 'weak' ? t.cards.weakEmptyMessage : t.cards.emptyMessage}
          actionLabel={t.common.goBack}
          onAction={leave}
        />
      </View>
    );
  }

  const word = session.queue[session.index];
  if (outcome || !word) {
    if (!outcome) return null;
    const { result, leftEarly, waiting } = outcome;
    const known = session.known.length, all = known + session.missed.length;
    const title = leftEarly ? t.cards.leftTitle : t.cards.doneTitle;
    return (
      <View key="result" style={[s.page, { backgroundColor: c.wall }]}>
        {bar}
        <TopBar onExit={leave} />
        <ScrollView contentContainerStyle={s.result} showsVerticalScrollIndicator={false}>
          <Txt v="title" accessibilityRole="header">{chrome.reviewDoneTitle ? sentence(chrome.reviewDoneTitle) : title}</Txt>
          {chrome.reviewDoneTitle ? <Txt v="strong">{title}</Txt> : null}
          <Txt color={c.ink2} style={s.summary}>{t.cards.summary(known, all)}</Txt>
          {result.xpAwarded > 0 && <Txt v="strong">{t.lesson.xp(result.xpAwarded)}</Txt>}
          <Meter value={known / Math.max(1, all)} style={s.known} />
          <View style={s.rewards}><Rewards rewards={rewardsOf(result)} /></View>
        </ScrollView>
        <View style={[s.foot, s.ways, { paddingBottom: insets.bottom + 14 }]}>
          {waiting > 0 && <Btn over={t.cards.more(waiting)} label={t.common.continue} onPress={goOn} />}
          <Btn label={t.common.done} kind={waiting > 0 ? 'outline' : 'action'} onPress={leave} />
        </View>
      </View>
    );
  }

  const faceOf = (w: VocabWord) => {
    const position = Math.max(0, content.vocabThemes.findIndex((x) => x.id === w.theme));
    return { word: w, facts: factsOf(w), reversed, motif: THEME_MOTIF[w.theme] ?? unitMotif(position), dyes: palette(position) };
  };
  const after = session.queue[session.index + 1];
  const face = faceOf(word);
  const place = [session.index + 1, session.queue.length] as const;

  return (
    <View style={[s.page, { backgroundColor: c.wall }]}>
      {bar}
      <TopBar
        onExit={leave}
        right={(
          <View style={s.right}>
            <Txt v="smallStrong" color={c.ink2} style={s.count} accessible={false}>{place.join('/')}</Txt>
            {before && <Press onPress={undo} feel="none" style={s.undo} accessibilityLabel={t.cards.undo}><Icon name="undo" color={c.ink} size={22} /></Press>}
          </View>
        )}
      >
        <Thread value={session.index / session.queue.length} label={t.cards.cardOf(...place)} />
      </TopBar>

      <View style={s.table}>
        <SwipeCard
          key={`${session.index}-${word.id}`}
          width={width}
          under={after && after !== word && <Card {...faceOf(after)} side="front" />}
          right={t.cards.know}
          left={t.cards.still}
          claim={() => {
            if (seen) return claim();
            // An answer nobody has looked at is not one: show it instead.
            turn();
            return false;
          }}
          onSwiped={(knows, gone) => {
            // A card stopped on its way out answers nothing.
            if (gone) answer(knows); else busy.current = false;
          }}
        >
          <TurnCard
            front={<Card {...face} side="front" />}
            back={<Card {...face} side="back" />}
            turned={turned}
            onTurn={turn}
            accessibilityLabel={spoken(word, turned ? 'back' : 'front')}
            accessibilityHint={t.cards.flipHint}
          />
          {/* Beside the card and not in it, because the card is one thing to a screen reader. Not while the Kurdish word is what is asked. */}
          {(turned || !reversed) && <ListenButton wordId={word.id} word={word.wordKu} style={s.listen} />}
        </SwipeCard>
      </View>

      {/* Same place, same height, before and after the flip: the thumb never has to look for them. */}
      <View style={[s.foot, s.buttons, { paddingBottom: insets.bottom + 14 }]}>
        {seen ? (
          <>
            <Btn label={t.cards.still} kind="outline" onPress={() => { if (settled() && claim()) answer(false); }} style={s.page} feel="none" />
            <Btn label={t.cards.know} kind="solid" color={c.right} textColor={c.onVerdict} onPress={() => { if (settled() && claim()) answer(true); }} style={s.page} feel="none" />
          </>
        ) : <Btn label={reversed ? t.cards.showKurdish : t.cards.showMeaning} onPress={() => { if (settled()) turn(); }} style={s.page} feel="none" />}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1 },
  right: { flexDirection: 'row', alignItems: 'center' },
  count: { paddingRight: 10, paddingLeft: 12 },
  undo: { width: 44, height: 48, alignItems: 'center', justifyContent: 'center' },
  table: { flex: 1, alignItems: 'center', marginTop: 8 },
  listen: { position: 'absolute', top: 6, right: 6 },
  foot: { paddingHorizontal: GUTTER, paddingTop: 14, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  buttons: { flexDirection: 'row', gap: 10 },
  ways: { gap: 10 },
  result: { paddingHorizontal: GUTTER, paddingTop: 12, paddingBottom: 20, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  summary: { marginTop: 8 },
  known: { width: '100%', height: 8, marginTop: 14 },
  rewards: { marginTop: 22 },
});
