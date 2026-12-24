import React, { useState, useMemo, useRef, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, StatusBar } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { SPACING, FONT_SIZE, ThemeColors } from '../theme';
import { useTheme } from '../theme/ThemeProvider';
import { useLang } from '../i18n/LanguageProvider';
import { announce } from '../hooks/useAnnounce';
import { useChrome } from '../hooks/useChrome';
import { useTrackContent } from '../hooks/useTrackContent';
import { useProgressStore, ReviewResult } from '../stores/progressStore';
import { useSettingsStore } from '../stores/settingsStore';
import { RootStackParamList } from '../navigation/AppNavigator';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { haptics } from '../utils/haptics';
import { playSound, stopWord } from '../utils/sounds';
import AnimatedProgressBar from '../components/ui/AnimatedProgressBar';
import Button from '../components/ui/Button';
import CelebrationOverlay, { Celebration, celebrationsFor } from '../components/ui/CelebrationOverlay';
import EmptyState from '../components/ui/EmptyState';
import CardFace, { CardSide, LISTEN_INSET, MAX_CARD_WIDTH, spokenFace } from '../components/flashcards/CardFace';
import FlipCard from '../components/flashcards/FlipCard';
import RatingSheet from '../components/flashcards/RatingSheet';
import ReviewSummary from '../components/flashcards/ReviewSummary';
import SwipeCard from '../components/flashcards/SwipeCard';
import { DeckRequest, FlashcardSession, dealDeck, rateCard, reviewWords, startSession } from '../components/flashcards/session';
import { useSummaryFirst } from '../components/flashcards/useSummaryFirst';
import ListenButton from '../components/vocab/ListenButton';
import { useWordFacts } from '../components/vocab/useWordFacts';

type RoutePropType = RouteProp<RootStackParamList, 'Flashcard'>;

/** The second tap of a double tap comes within this. */
const DOUBLE_TAP_MS = 300;

/**
 * Navigating here while the screen is already open (a tapped reminder does)
 * only changes its params, so they are the key: another request is another deck.
 */
export default function FlashcardScreen() {
  const { params } = useRoute<RoutePropType>();
  return <Deck key={[params.theme, params.mode, params.vocabId].join('|')} request={params} />;
}

function Deck({ request }: { request: DeckRequest }) {
  const { theme, mode, vocabId } = request;
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { colors: c, scheme } = useTheme();
  const { t } = useLang();
  const chrome = useChrome();
  const styles = useMemo(() => makeStyles(c), [c]);
  const content = useTrackContent();
  const factsOf = useWordFacts();
  const cardDirection = useSettingsStore((st) => st.cardDirection);
  const startVocabReview = useProgressStore((st) => st.startVocabReview);
  const updateVocabMastery = useProgressStore((st) => st.updateVocabMastery);
  const undoVocabAnswer = useProgressStore((st) => st.undoVocabAnswer);
  const completeVocabReview = useProgressStore((st) => st.completeVocabReview);

  // The deck is dealt once: answering pushes a word's next review into the
  // future, which would otherwise shrink the list mid-session.
  const deal = (from: DeckRequest, seen?: ReadonlySet<string>) =>
    startSession(dealDeck(from, content, useProgressStore.getState().vocabMastery, seen));
  const [session, setSession] = useState<FlashcardSession>(() => deal(request));
  /** The session before the last answer, while that answer can still be taken back. */
  const [before, setBefore] = useState<FlashcardSession | null>(null);
  const [turned, setTurned] = useState(false);
  // Once the answer has been seen the card can be rated, also after turning it back.
  const [seen, setSeen] = useState(false);
  const [outcome, setOutcome] = useState<{ result: ReviewResult; leftEarly: boolean; waiting: number } | null>(null);
  /** Every word answered since the screen was opened, over all its sessions. */
  const answeredRef = useRef(new Set<string>());
  const [celebrations, setCelebrations] = useState<Celebration[]>([]);

  // One answer per card: a button tapped while the card flies away (or a double
  // tap) must not rate it twice or skip the next one.
  const lockRef = useRef(false);
  const claim = () => {
    if (lockRef.current) return false;
    lockRef.current = true;
    return true;
  };
  useEffect(() => { lockRef.current = false; }, [session]);

  // "Show answer" and the two ratings stand in the same place. The second tap of
  // a double tap would rate a card nobody has read, or give the next one away.
  const swappedAt = useRef(0);
  const buttonsSettled = () => Date.now() - swappedAt.current >= DOUBLE_TAP_MS;

  // Every answer is saved and paid as it is given. This only closes the session
  // when the screen goes away in some other way than through its own buttons.
  const finishedRef = useRef(false);
  useEffect(() => {
    startVocabReview();
    return () => { if (!finishedRef.current) completeVocabReview({ leftEarly: true }); };
  }, [startVocabReview, completeVocabReview]);

  const askSide: CardSide = cardDirection === 'tr_en_to_ku' ? 'meaning' : 'taught';
  const answerSide: CardSide = askSide === 'taught' ? 'meaning' : 'taught';
  const word = session.queue[session.index];
  const facts = useMemo(() => word && factsOf(word), [word, factsOf]);
  const nextWord = session.queue[session.index + 1];
  const nextFacts = useMemo(() => nextWord && factsOf(nextWord), [nextWord, factsOf]);
  const themeId = theme ?? (vocabId ? content.getVocabById(vocabId)?.theme : undefined);
  const accent = content.vocabThemes.find((th) => th.id === themeId)?.color ?? c.fire[600];

  const finish = (leftEarly: boolean) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const result = completeVocabReview({ leftEarly });
    const waiting = mode ? reviewWords(mode, content, useProgressStore.getState().vocabMastery, answeredRef.current).length : 0;
    if (!leftEarly) playSound('success');
    setCelebrations(celebrationsFor(result));
    setBefore(null);
    setOutcome({ result, leftEarly, waiting });
  };

  useSummaryFirst(session.index > 0 && !outcome, () => finish(true));

  const goOn = () => {
    startVocabReview();
    finishedRef.current = false;
    setSession(deal({ mode }, answeredRef.current));
    setOutcome(null);
  };

  const turn = () => {
    playSound('click');
    haptics.light();
    if (!turned && word && facts) announce(spokenFace(word, facts, answerSide, true, t));
    if (!seen) swappedAt.current = Date.now();
    setTurned(!turned);
    setSeen(true);
  };

  /** Record the learner's verdict on the current card and move on. */
  const answer = (knows: boolean) => {
    updateVocabMastery(word.id, knows);
    answeredRef.current.add(word.id);
    // The word just answered would silence the sounds of the answer.
    stopWord();
    playSound('click');
    if (knows) haptics.success();
    else haptics.light();
    const next = rateCard(session, knows);
    const following = next.queue[next.index];
    swappedAt.current = Date.now();
    setBefore(session);
    setSession(next);
    setTurned(false);
    setSeen(false);
    if (following) announce(spokenFace(following, factsOf(following), askSide, false, t));
    else finish(false);
  };

  const undo = () => {
    if (!before || !claim()) return;
    undoVocabAnswer();
    haptics.selection();
    const { wordKu, id } = before.queue[before.index];
    if (![...before.known, ...before.missed].includes(id)) answeredRef.current.delete(id);
    announce(t.flashcard.undoneA11y(wordKu));
    setSession(before);
    setBefore(null);
    // Its answer has been seen, so it can be rated again right away.
    setTurned(true);
    setSeen(true);
  };

  let body: React.ReactNode;
  if (session.queue.length === 0) {
    body = (
      <>
        <View style={styles.header}>
          <CloseButton />
        </View>
        <ScrollView contentContainerStyle={styles.empty} alwaysBounceVertical={false}>
          <EmptyState
            icon={mode ? 'checkmark-done-circle-outline' : 'albums-outline'}
            titleKu={mode ? chrome.reviewDoneTitle : chrome.noWordsTitle}
            title={mode === 'review' ? t.review.emptyTitle : mode === 'weak' ? t.review.weakEmptyTitle : t.flashcard.noWordsTitle}
            message={mode === 'review' ? t.review.emptyMessage : mode === 'weak' ? t.review.weakEmptyMessage : t.flashcard.noWordsMessage}
          />
        </ScrollView>
        <View style={styles.emptyAction}>
          <Button label={t.common.goBack} onPress={() => navigation.goBack()} />
        </View>
      </>
    );
  } else if (outcome || !word || !facts) {
    body = outcome && (
      <>
        <ReviewSummary
          known={session.known.length}
          learning={session.missed.length}
          xp={outcome.result.xpAwarded}
          leftEarly={outcome.leftEarly}
          waiting={outcome.waiting}
          accent={accent}
          onContinue={goOn}
          onDone={() => navigation.goBack()}
        />
        <CelebrationOverlay celebration={celebrations[0] ?? null} onDismiss={() => setCelebrations((q) => q.slice(1))} />
      </>
    );
  } else {
    const position = `${session.index + 1} / ${session.queue.length}`;
    body = (
      <>
        <View style={styles.header}>
          <CloseButton />
          <View style={styles.progress}>
            <AnimatedProgressBar progress={session.index / session.queue.length} valueText={position} fillColor={accent} />
            {/* The bar speaks the same numbers. */}
            <Text style={styles.counter} accessibilityElementsHidden importantForAccessibility="no">{position}</Text>
          </View>
          {before && (
            <TouchableOpacity onPress={undo} style={styles.undoBtn} accessibilityRole="button" accessibilityLabel={t.flashcard.undoA11y}>
              <Ionicons name="arrow-undo" size={18} color={c.fireText} />
              <Text style={styles.undoText} maxFontSizeMultiplier={1.6}>{t.flashcard.undo}</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.cardArea}>
          <View style={styles.deck}>
            {/* The next card, peeking out from under this one. Not to be read ahead by a screen reader. */}
            {nextWord && nextFacts && (
              <View style={styles.nextCard} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                <CardFace word={nextWord} facts={nextFacts} side={askSide} isAnswer={false} accent={accent} />
              </View>
            )}
            <SwipeCard
              key={session.index}
              style={styles.currentCard}
              leftLabel={t.flashcard.learning}
              rightLabel={t.flashcard.known}
              claim={() => {
                if (seen) return claim();
                // An answer nobody has looked at is not one: show it instead.
                turn();
                return false;
              }}
              onSwiped={(direction) => answer(direction === 'right')}
            >
              <FlipCard
                turned={turned}
                onTurn={turn}
                front={<CardFace word={word} facts={facts} side={askSide} isAnswer={false} accent={accent} />}
                back={<CardFace word={word} facts={facts} side={answerSide} isAnswer accent={accent} />}
                accessibilityLabel={spokenFace(word, facts, turned ? answerSide : askSide, turned, t)}
                accessibilityHint={t.flashcard.flipHint}
              />
              {/* Beside the card, not on it: the card is one element to a screen reader. Not while the Kurdish word is what is asked. */}
              {turned || askSide === 'taught' ? (
                <View style={styles.listen}>
                  <ListenButton wordId={word.id} word={word.wordKu} />
                </View>
              ) : null}
            </SwipeCard>
          </View>
        </View>

        <RatingSheet
          seen={seen}
          showHint={session.index === 0}
          bottomInset={insets.bottom}
          onTurn={() => { if (buttonsSettled()) turn(); }}
          onRate={(knows) => { if (buttonsSettled() && claim()) answer(knows); }}
        />
      </>
    );
  }

  const cardsUp = session.queue.length > 0 && !outcome;
  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: cardsUp ? 0 : insets.bottom }]}>
      <StatusBar barStyle={scheme === 'dark' ? 'light-content' : 'dark-content'} />
      {body}
    </View>
  );
}

function CloseButton() {
  const navigation = useNavigation();
  const { colors: c } = useTheme();
  const { t } = useLang();
  return (
    <TouchableOpacity onPress={() => navigation.goBack()} style={closeStyle.button} accessibilityRole="button" accessibilityLabel={t.common.close}>
      <Ionicons name="close" size={28} color={c.gray[600]} />
    </TouchableOpacity>
  );
}

const closeStyle = StyleSheet.create({
  button: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
});

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.cream[50] },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: SPACING.md, paddingTop: SPACING.sm, gap: SPACING.sm },
  // With large text it is taller than a small screen, so the button stays below what scrolls.
  empty: { flexGrow: 1 },
  emptyAction: { paddingHorizontal: SPACING.lg, paddingBottom: SPACING.md },
  progress: { flex: 1, gap: 4 },
  counter: { fontSize: FONT_SIZE.xs, fontWeight: '600', color: c.gray[500], textAlign: 'center' },
  undoBtn: { minWidth: 44, minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: 4 },
  undoText: { fontSize: FONT_SIZE.sm, fontWeight: '700', color: c.fireText },
  cardArea: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: SPACING.lg, paddingVertical: SPACING.md },
  // As tall as the room between the header and the buttons, up to a card's proportions.
  deck: { flex: 1, width: '100%', maxWidth: MAX_CARD_WIDTH, maxHeight: 440 },
  currentCard: { flex: 1 },
  listen: { position: 'absolute', top: LISTEN_INSET, right: LISTEN_INSET },
  nextCard: { ...StyleSheet.absoluteFillObject, opacity: 0.88, transform: [{ translateY: 18 }, { scale: 0.95 }] },
});
