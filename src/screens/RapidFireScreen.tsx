import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, StatusBar } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SPACING, FONT_SIZE, ThemeColors } from '../theme';
import { useTheme } from '../theme/ThemeProvider';
import { useLang } from '../i18n/LanguageProvider';
import { vocabGloss } from '../i18n/content';
import { announce } from '../hooks/useAnnounce';
import { useTrackContent } from '../hooks/useTrackContent';
import { useChrome } from '../hooks/useChrome';
import { RapidFireResult, selectWeakVocabIds, useProgressStore } from '../stores/progressStore';
import { RootStackParamList } from '../navigation/AppNavigator';
import { haptics } from '../utils/haptics';
import { playSound } from '../utils/sounds';
import CelebrationOverlay, { Celebration, celebrationsFor } from '../components/ui/CelebrationOverlay';
import EmptyState from '../components/ui/EmptyState';
import { useSummaryFirst } from '../components/flashcards/useSummaryFirst';
import PlayPanel from '../components/marathon/PlayPanel';
import ResultPanel from '../components/marathon/ResultPanel';
import StartPanel from '../components/marathon/StartPanel';
import type { Round } from '../components/marathon/round';
import { useMarathon } from '../components/marathon/useMarathon';
import { useScreenReader } from '../components/marathon/useScreenReader';

const spokenCard = ({ card }: Round) => `${card.word.wordKu}. ${card.candidateMeaning}`;

export default function RapidFireScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const { colors: c, scheme } = useTheme();
  const { t, lang } = useLang();
  const chrome = useChrome();
  const styles = useMemo(() => makeStyles(c), [c]);
  const { vocabulary } = useTrackContent();
  const addWordToDeck = useProgressStore((st) => st.addWordToDeck);
  const vocabMastery = useProgressStore((st) => st.vocabMastery);
  const screenReader = useScreenReader();

  const [result, setResult] = useState<RapidFireResult | null>(null);
  const [celebrations, setCelebrations] = useState<Celebration[]>([]);

  const game = useMarathon({
    onStep: (next, previous) => {
      if (next.asked === previous.asked) {
        // Back from a correction or a pause; the button that led here is gone.
        if (next.phase === 'asking' && previous.phase !== 'asking') announce(spokenCard(next));
        return;
      }
      const wasRight = next.right > previous.right;
      if (wasRight) {
        haptics.light();
        playSound('click');
      } else {
        haptics.error();
        playSound('wrong');
      }
      const verdict = wasRight ? t.feedback.correct : t.feedback.wrong;
      if (next.phase === 'asking') announce(`${verdict}. ${spokenCard(next)}`);
      if (next.phase === 'correcting') {
        announce(`${verdict}. ${t.marathon.rightPair} ${next.card.word.wordKu}: ${vocabGloss(next.card.word, lang)}`);
      }
    },
    onOver: (_, saved) => {
      // Nothing to cheer about in a round that was not worth the name.
      if (saved.counted || saved.isNewBest) {
        playSound('success');
        haptics.success();
      }
      setResult(saved);
      setCelebrations(celebrationsFor(saved));
    },
  });
  const { round } = game;
  const playing = round !== null && round.phase !== 'over';

  // One answer per card: a button tapped while the card flies away (or a double
  // tap) must not answer the next one as well.
  const lockRef = useRef(false);
  const claim = () => {
    if (lockRef.current) return false;
    lockRef.current = true;
    return true;
  };
  const card = round?.card;
  useEffect(() => { lockRef.current = false; }, [card]);

  useSummaryFirst(playing && round.asked > 0, game.stop);

  const start = (timed: boolean) => {
    setResult(null);
    setCelebrations([]);
    announce(spokenCard(game.start(timed)));
  };

  // The missed words that still want practice. A word that is new to the deck is
  // not weak, because it was never reviewed; once known again neither is true.
  const weak = useMemo(() => new Set(selectWeakVocabIds(vocabMastery)), [vocabMastery]);
  const toPractise = (round?.missed ?? []).filter(({ id }) => weak.has(id) || !vocabMastery[id]?.lastReviewedAt);

  const practiceMissed = () => {
    toPractise.forEach((word) => addWordToDeck(word.id));
    // New ones are due and not weak. They are only asked while the deck is small,
    // so one review holds them all.
    navigation.navigate('Flashcard', { mode: toPractise.every((word) => weak.has(word.id)) ? 'weak' : 'review' });
  };

  let body: React.ReactNode;
  if (vocabulary.length === 0) {
    // A track with no words has nothing to draw a card from, so the game cannot start.
    body = (
      <EmptyState
        icon="albums-outline"
        titleKu={chrome.noWordsTitle}
        title={t.flashcard.noWordsTitle}
        message={t.flashcard.noWordsMessage}
        actionLabel={t.common.goBack}
        onAction={() => navigation.goBack()}
      />
    );
  } else if (!round) {
    body = <StartPanel best={game.best} met={game.met} toppedUp={game.toppedUp} untimedOnly={screenReader} onStart={start} />;
  } else if (playing) {
    body = (
      <View style={styles.play}>
        <PlayPanel round={round} claim={claim} onAnswer={game.answer} onNext={game.next} />
      </View>
    );
  } else {
    body = result && (
      <ResultPanel
        round={round}
        result={result}
        // The same kind of round again; the clock is chosen on the start screen.
        onAgain={() => start(round.timed)}
        onPracticeMissed={toPractise.length > 0 ? practiceMissed : undefined}
        onQuit={() => navigation.goBack()}
      />
    );
  }

  return (
    <View style={[styles.container, { paddingBottom: insets.bottom }]}>
      <StatusBar barStyle={scheme === 'dark' ? 'light-content' : 'dark-content'} />
      <View style={[styles.header, { paddingTop: insets.top + SPACING.sm }]}>
        <TouchableOpacity
          onPress={() => { haptics.selection(); navigation.goBack(); }}
          style={styles.closeBtn}
          accessibilityRole="button"
          accessibilityLabel={t.common.close}
        >
          <Ionicons name="close" size={26} color={c.midnight[800]} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} maxFontSizeMultiplier={1.4} accessibilityRole="header">{t.marathon.title}</Text>
        {/* As wide as the button, so the title is in the middle. */}
        <View style={styles.closeBtn} />
      </View>
      {body}
      <CelebrationOverlay celebration={celebrations[0] ?? null} onDismiss={() => setCelebrations((q) => q.slice(1))} />
    </View>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.cream[50] },
  header: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: SPACING.sm, paddingBottom: SPACING.sm,
    borderBottomWidth: 1, borderBottomColor: c.gray[100], backgroundColor: c.white,
  },
  closeBtn: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { flex: 1, fontSize: FONT_SIZE.lg, fontWeight: '800', color: c.midnight[800], letterSpacing: -0.3, textAlign: 'center' },
  play: { flex: 1, padding: SPACING.md },
});
