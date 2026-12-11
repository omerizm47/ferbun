import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, StatusBar, Pressable,
} from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming, withSpring, interpolate, runOnJS, FadeInUp, FadeIn } from 'react-native-reanimated';
import { PanGestureHandler, State } from 'react-native-gesture-handler';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { SPACING, RADIUS, FONT_SIZE, SHADOWS, TYPOGRAPHY, ThemeColors } from '../theme';
import { useTheme } from '../theme/ThemeProvider';
import { useLang } from '../i18n/LanguageProvider';
import { vocabGloss, vocabExample, upper } from '../i18n/content';
import { partOfSpeechLabel } from '../i18n/partOfSpeech';
import { getVocabByTheme, getVocabById, VOCAB_THEMES } from '../data/vocabulary';
import { VocabWord } from '../data/types';
import { useProgressStore, selectWeakVocabIds } from '../stores/progressStore';
import { useSettingsStore } from '../stores/settingsStore';
import { RootStackParamList } from '../navigation/AppNavigator';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { haptics } from '../utils/haptics';
import { KurdishSun, KilimBorder, KilimDiamond } from '../components/ui/KurdishDecorations';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import CelebrationOverlay, { Celebration } from '../components/ui/CelebrationOverlay';
import { speakKurdish } from '../utils/speech';
import { playSound } from '../utils/sounds';

type RoutePropType = RouteProp<RootStackParamList, 'Flashcard'>;

export default function FlashcardScreen() {
  const navigation = useNavigation();
  const route = useRoute<RoutePropType>();
  const { theme, mode } = route.params;
  const isReview = mode === 'review';
  const isWeak = mode === 'weak';
  const insets = useSafeAreaInsets();
  const { updateVocabMastery, getDueVocabIds, completeVocabReview, vocabMastery } = useProgressStore();
  const cardDirection = useSettingsStore((st) => st.cardDirection);
  // The queue is snapshotted once at mount: answering pushes a word's next
  // review into the future, which would otherwise shrink the list mid-session.
  const words = useMemo(() => {
    if (isReview) {
      return getDueVocabIds().map((id) => getVocabById(id)).filter((w): w is VocabWord => !!w);
    }
    if (isWeak) {
      return selectWeakVocabIds(vocabMastery).map((id) => getVocabById(id)).filter((w): w is VocabWord => !!w);
    }
    return theme ? getVocabByTheme(theme) : [];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isReview, isWeak, theme]);
  const themeInfo = theme ? VOCAB_THEMES.find((t) => t.id === theme) : undefined;
  const { colors: c, scheme } = useTheme();
  const { t, lang } = useLang();
  const styles = useMemo(() => makeStyles(c), [c]);
  const barStyle = scheme === 'dark' ? 'light-content' : 'dark-content';

  const [queue, setQueue] = useState<VocabWord[]>(() => words);
  const [failedIds, setFailedIds] = useState<Set<string>>(() => new Set());
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [knownCount, setKnownCount] = useState(0);
  const [celebrations, setCelebrations] = useState<Celebration[]>([]);
  const [xpAwarded, setXpAwarded] = useState(0);
  // One answer per card: a button tap during the swipe-away animation (or a
  // double tap) must not process the same card twice or skip the next one.
  const busyRef = useRef(false);
  // Cards in this session that were real reviews (new to the deck or due).
  const countedRef = useRef(0);
  const finishedRef = useRef(false);
  useEffect(() => {
    busyRef.current = false;
  }, [currentIndex]);

  const spin = useSharedValue(0);
  const frontStyle = useAnimatedStyle(() => ({
    transform: [{ perspective: 1000 }, { rotateY: `${interpolate(spin.value, [0, 1], [0, 180])}deg` }],
  }));
  const backStyle = useAnimatedStyle(() => ({
    transform: [{ perspective: 1000 }, { rotateY: `${interpolate(spin.value, [0, 1], [180, 360])}deg` }],
  }));

  const flip = () => {
    playSound('click');
    const next = !isFlipped;
    setIsFlipped(next);
    spin.value = withTiming(next ? 1 : 0, { duration: 420 });
    haptics.light();
  };

  const word = queue[currentIndex];


  const progress = queue.length > 0 ? currentIndex / queue.length : 0;
  const accent = themeInfo?.color || c.fire[600];

  /** Record the learner's verdict for the current card and move on. */
  const answer = (known: boolean) => {
    const current = queue[currentIndex];
    if (!current) return;
    playSound('click');
    const missedThisSession = failedIds.has(current.id);
    if (known) {
      // A card missed earlier in this session was just shown with its answer, so
      // "I know it" now is not evidence of memory: it stays at its reset level.
      if (!missedThisSession) {
        if (updateVocabMastery(current.id, true).counted) countedRef.current += 1;
        setKnownCount((n) => n + 1);
      }
      haptics.success();
      advance(false);
    } else {
      const { counted } = updateVocabMastery(current.id, false);
      if (counted && !missedThisSession) countedRef.current += 1;
      setFailedIds((prev) => {
        const next = new Set(prev);
        next.add(current.id);
        return next;
      });
      setQueue((prev) => [...prev, current]);
      haptics.light();
      advance(true);
    }
  };

  const handleKnow = () => {
    if (busyRef.current) return;
    busyRef.current = true;
    answer(true);
  };

  const handleDontKnow = () => {
    if (busyRef.current) return;
    busyRef.current = true;
    answer(false);
  };

  const advance = (isAppending: boolean = false) => {
    setIsFlipped(false);
    spin.value = 0;
    if (!isAppending && currentIndex >= queue.length - 1) {
      if (finishedRef.current) return;
      finishedRef.current = true;
      playSound('success');
      // XP only when the session contained real reviews (new or due words), so
      // re-running a deck that is not due cannot farm XP.
      const res = completeVocabReview(countedRef.current > 0 ? 10 : 0);
      setXpAwarded(res.xpAwarded);
      const queued: Celebration[] = [];
      if (res.streakMilestone) queued.push({ kind: 'streak', tier: res.streakMilestone });
      if (res.leveledUp) queued.push({ kind: 'level', level: res.newLevel });
      res.newBadgeIds.forEach((badgeId) => queued.push({ kind: 'badge', badgeId }));
      setCelebrations(queued);
      setCurrentIndex(queue.length); // trigger finish
    } else {
      setCurrentIndex((i) => i + 1);
    }
  };

  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);

  const swipeStyle = useAnimatedStyle(() => {
    const rotate = `${interpolate(translateX.value, [-200, 200], [-8, 8])}deg`;
    return {
      transform: [
        { translateX: translateX.value },
        { translateY: translateY.value },
        { rotate: rotate },
      ],
    };
  });

  const knowIndicatorStyle = useAnimatedStyle(() => {
    const opacity = interpolate(translateX.value, [0, 80], [0, 1], 'clamp');
    return { opacity };
  });

  const dontKnowIndicatorStyle = useAnimatedStyle(() => {
    const opacity = interpolate(translateX.value, [-80, 0], [1, 0], 'clamp');
    return { opacity };
  });

  /** End of the fling animation: apply the verdict (the card is already locked). */
  const finishSwipe = (known: boolean, finished: boolean) => {
    translateX.value = 0;
    translateY.value = 0;
    if (finished) answer(known);
    else busyRef.current = false;
  };

  const onGestureEvent = (event: any) => {
    translateX.value = event.nativeEvent.translationX;
    translateY.value = event.nativeEvent.translationY;
  };

  const springBack = () => {
    translateX.value = withSpring(0);
    translateY.value = withSpring(0);
  };

  const onHandlerStateChange = (event: any) => {
    const { state, translationX } = event.nativeEvent;
    if (state === State.CANCELLED || state === State.FAILED) {
      springBack();
      return;
    }
    if (state !== State.END) return;
    const known = translationX > 120;
    const unknown = translationX < -120;
    if ((!known && !unknown) || busyRef.current) {
      springBack();
      return;
    }
    busyRef.current = true;
    translateX.value = withTiming(known ? 500 : -500, { duration: 250 }, (finished) => {
      runOnJS(finishSwipe)(known, !!finished);
    });
  };

  // Empty state check
  if (words.length === 0) {
    return (
      <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.closeBtn} accessibilityRole="button" accessibilityLabel={t.common.close}>
            <Ionicons name="close" size={28} color={c.gray[600]} />
          </TouchableOpacity>
          <View style={{ flex: 1 }} />
        </View>
        <EmptyState
          icon={isReview || isWeak ? 'checkmark-done-circle-outline' : 'albums-outline'}
          titleKu={isReview || isWeak ? 'Baş e!' : 'Peyv tune'}
          title={isReview ? t.review.emptyTitle : isWeak ? t.review.weakEmptyTitle : t.flashcard.noWordsTitle}
          message={isReview ? t.review.emptyMessage : isWeak ? t.review.weakEmptyMessage : t.flashcard.noWordsMessage}
          actionLabel={t.common.goBack}
          onAction={() => navigation.goBack()}
        />
      </View>
    );
  }

  // Finish screen
  if (currentIndex >= queue.length) {
    const accent = themeInfo?.color || c.fire[600];
    return (
      <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <View style={styles.finishScreen}>
          <View style={styles.medalWrap}>
            <View style={styles.medalRays} pointerEvents="none">
              <KurdishSun size={150} color={c.fire[200]} />
            </View>
            <View style={[styles.medal, { backgroundColor: accent }, SHADOWS.lg]}>
              <Ionicons name="ribbon" size={52} color="#FFFFFF" />
            </View>
          </View>
          <Text style={styles.finishTitle}>Baş e!</Text>
          <Text style={styles.finishTitleEn}>{upper(t.flashcard.reviewComplete, lang)}</Text>
          <View style={styles.finishKilim} pointerEvents="none">
            <KilimBorder width={120} color={c.fire[300]} />
          </View>
          <Text style={styles.finishSub}>{t.flashcard.reviewed(words.length)}</Text>
          <View style={styles.finishStats}>
            <View style={styles.fStatBox}>
              <Ionicons name="checkmark-done" size={18} color={c.kurdish[500]} />
              <Text style={styles.fStatVal}>{knownCount}</Text>
              <Text style={styles.fStatLabel}>{upper(t.flashcard.known, lang)}</Text>
            </View>
            <View style={styles.fStatBox}>
              <Ionicons name="refresh" size={18} color={c.fire[500]} />
              <Text style={styles.fStatVal}>{words.length - knownCount}</Text>
              <Text style={styles.fStatLabel}>{upper(t.flashcard.learning, lang)}</Text>
            </View>
            <View style={styles.fStatBox}>
              <Ionicons name="star" size={18} color={c.warning} />
              <Text style={styles.fStatVal}>+{xpAwarded}</Text>
              <Text style={styles.fStatLabel}>{t.lesson.xpLabel}</Text>
            </View>
          </View>
          <Button label={t.common.done} icon="checkmark" iconPosition="right" onPress={() => navigation.goBack()} style={styles.finishBtn} />
        </View>
        <CelebrationOverlay
          celebration={celebrations[0] ?? null}
          onDismiss={() => setCelebrations((q) => q.slice(1))}
        />
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle={barStyle} />
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.closeBtn} accessibilityRole="button" accessibilityLabel={t.common.close}>
          <Ionicons name="close" size={28} color={c.gray[600]} />
        </TouchableOpacity>
        <View style={styles.progressBarBg}>
          <View style={[styles.progressBarFill, { width: `${progress * 100}%`, backgroundColor: themeInfo?.color || c.fire[500] }]} />
        </View>
        <Text style={styles.counter}>{currentIndex + 1}/{queue.length}</Text>
      </View>

      {/* Card */}
      <View style={styles.cardArea}>
        {/* Next Card (Background Card Stack Effect) */}
        {currentIndex + 1 < queue.length && (
          <View style={[styles.backgroundCard, SHADOWS.sm]} pointerEvents="none">
            <View style={[styles.cardTopBar, { backgroundColor: c.gray[200] }]} />
            <View style={styles.cardSun} pointerEvents="none">
              <KurdishSun size={170} color={c.gray[100]} />
            </View>
            <View style={styles.cardCorner} pointerEvents="none">
              <KilimDiamond size={26} color={c.gray[100]} />
            </View>
            <Text style={[styles.cardLabel, { color: c.gray[300] }]}>
              {cardDirection === 'tr_en_to_ku' ? upper(t.flashcard.back, lang) : 'Kurdî'}
            </Text>
            <Text style={[styles.cardWord, { color: c.gray[300] }]} numberOfLines={2} adjustsFontSizeToFit>
              {cardDirection === 'tr_en_to_ku'
                ? vocabGloss(queue[currentIndex + 1], lang)
                : queue[currentIndex + 1].wordKu}
            </Text>
            {cardDirection !== 'tr_en_to_ku' && queue[currentIndex + 1].gender && (
              <Text style={[styles.genderBadge, { backgroundColor: c.gray[50], color: c.gray[300] }]}>
                {queue[currentIndex + 1].gender === 'm' ? `nêr · ${t.flashcard.masculine}` : `mê · ${t.flashcard.feminine}`}
              </Text>
            )}
            <View style={styles.tapHintRow}>
              <Ionicons name="sync-outline" size={14} color={c.gray[200]} />
              <Text style={[styles.tapHint, { color: c.gray[200] }]}>{t.flashcard.tapReveal}</Text>
            </View>
          </View>
        )}

        {/* Current Card (Interactive / Swipeable) */}
        <PanGestureHandler
          onGestureEvent={onGestureEvent}
          onHandlerStateChange={onHandlerStateChange}
          activeOffsetX={[-15, 15]}
        >
          <Animated.View style={[styles.activeCardContainer, swipeStyle]}>
            {/* Swipe Indicators */}
            <Animated.View style={[styles.swipeIndicator, styles.knowIndicator, knowIndicatorStyle]} pointerEvents="none">
              <Text style={[styles.swipeIndicatorText, { color: '#2E7D32' }]}>{lang === 'tr' ? 'BİLİYORUM' : 'I KNOW'}</Text>
            </Animated.View>
            <Animated.View style={[styles.swipeIndicator, styles.dontKnowIndicator, dontKnowIndicatorStyle]} pointerEvents="none">
              <Text style={[styles.swipeIndicatorText, { color: '#C62828' }]}>{lang === 'tr' ? 'TEKRAR' : 'LEARN'}</Text>
            </Animated.View>

            <Pressable
              style={styles.cardWrap}
              onPress={flip}
              accessibilityRole="button"
              accessibilityLabel={
                cardDirection === 'tr_en_to_ku'
                  ? (isFlipped ? `${word.wordKu}. ${t.flashcard.kurdish}` : `${vocabGloss(word, lang)}. ${t.flashcard.back}`)
                  : (isFlipped ? `${vocabGloss(word, lang)}. ${t.flashcard.back}` : `${word.wordKu}. ${t.flashcard.kurdish}`)
              }
              accessibilityHint={t.flashcard.flipHint}
            >
              {/* Front — Translation or Kurdish */}
              <Animated.View style={[styles.card, styles.cardFace, frontStyle]}>
                <View style={[styles.cardTopBar, { backgroundColor: cardDirection === 'tr_en_to_ku' ? c.kurdish[500] : accent }]} />
                <View style={styles.cardSun} pointerEvents="none">
                  <KurdishSun size={170} color={cardDirection === 'tr_en_to_ku' ? c.kurdish[500] : accent} />
                </View>
                <View style={styles.cardCorner} pointerEvents="none">
                  <KilimDiamond size={26} color={cardDirection === 'tr_en_to_ku' ? c.kurdish[500] : accent} />
                </View>

                <Text style={[styles.cardLabel, { color: cardDirection === 'tr_en_to_ku' ? c.kurdish[600] : accent }]}>
                  {cardDirection === 'tr_en_to_ku' ? upper(t.flashcard.back, lang) : 'Kurdî'}
                </Text>
                <Text style={styles.cardWord} numberOfLines={2} adjustsFontSizeToFit>
                  {cardDirection === 'tr_en_to_ku' ? vocabGloss(word, lang) : word.wordKu}
                </Text>

                {cardDirection === 'tr_en_to_ku' ? (
                  <>
                    <Text style={styles.cardPos}>{partOfSpeechLabel(word.partOfSpeech, lang)}</Text>
                    {word.exampleKu && (
                      <View style={[styles.exampleBox, { backgroundColor: c.gray[50], borderLeftWidth: 3, borderLeftColor: c.kurdish[400] }]}>
                        <Text style={[styles.exampleEn, { color: c.midnight[800], fontStyle: 'italic' }]}>{vocabExample(word, lang)}</Text>
                      </View>
                    )}
                  </>
                ) : (
                  word.gender && (
                    <Text style={styles.genderBadge}>
                      {word.gender === 'm' ? `nêr · ${t.flashcard.masculine}` : `mê · ${t.flashcard.feminine}`}
                    </Text>
                  )
                )}

                <View style={styles.tapHintRow}>
                  <Ionicons name="sync-outline" size={14} color={c.gray[300]} />
                  <Text style={styles.tapHint}>{t.flashcard.tapReveal}</Text>
                </View>
              </Animated.View>

              {/* Back — Kurdish or Translation */}
              <Animated.View style={[styles.card, styles.cardFace, backStyle]}>
                <View style={[styles.cardTopBar, { backgroundColor: cardDirection === 'tr_en_to_ku' ? accent : c.kurdish[500] }]} />
                <View style={styles.cardSun} pointerEvents="none">
                  <KurdishSun size={170} color={cardDirection === 'tr_en_to_ku' ? accent : c.kurdish[500]} />
                </View>
                <View style={styles.cardCorner} pointerEvents="none">
                  <KilimDiamond size={26} color={cardDirection === 'tr_en_to_ku' ? accent : c.kurdish[500]} />
                </View>

                <Text style={[styles.cardLabel, { color: cardDirection === 'tr_en_to_ku' ? accent : c.kurdish[600] }]}>
                  {cardDirection === 'tr_en_to_ku' ? 'Kurdî' : upper(t.flashcard.back, lang)}
                </Text>
                <Text style={styles.cardTranslation}>
                  {cardDirection === 'tr_en_to_ku' ? word.wordKu : vocabGloss(word, lang)}
                </Text>

                {cardDirection === 'tr_en_to_ku' ? (
                  word.gender && (
                    <Text style={styles.genderBadge}>
                      {word.gender === 'm' ? `nêr · ${t.flashcard.masculine}` : `mê · ${t.flashcard.feminine}`}
                    </Text>
                  )
                ) : (
                  <Text style={styles.cardPos}>{partOfSpeechLabel(word.partOfSpeech, lang)}</Text>
                )}

                {word.exampleKu && (
                  <View style={styles.exampleBox}>
                    <Text style={styles.exampleKu}>{word.exampleKu}</Text>
                    <Text style={styles.exampleEn}>{vocabExample(word, lang)}</Text>
                  </View>
                )}
              </Animated.View>
            </Pressable>

            {/* Speaker buttons sit on top of the card as siblings of the flip
                Pressable (a button inside a button is invalid on web and makes
                the presses fight). Shown once the back face is turned up. */}
            {isFlipped && (
              <Animated.View entering={FadeIn.delay(220).duration(200)} style={styles.speakerLayer} pointerEvents="box-none">
                <TouchableOpacity
                  style={styles.speakerBtn}
                  onPress={() => {
                    speakKurdish(word.wordKu);
                    haptics.light();
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={t.lesson.hearA11y(word.wordKu)}
                >
                  <Ionicons name="volume-medium-outline" size={20} color={cardDirection === 'tr_en_to_ku' ? accent : c.kurdish[500]} />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.speakerBtn, { right: 58 }]}
                  onPress={() => {
                    speakKurdish(word.wordKu, true);
                    haptics.light();
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={t.lesson.listenSlowA11y}
                >
                  <Ionicons name="volume-low-outline" size={20} color={cardDirection === 'tr_en_to_ku' ? accent : c.kurdish[500]} />
                </TouchableOpacity>
              </Animated.View>
            )}
          </Animated.View>
        </PanGestureHandler>
      </View>

      {/* Actions */}
      {isFlipped && (
        <Animated.View entering={FadeInUp.duration(260)} style={[styles.actionSheet, { paddingBottom: insets.bottom + SPACING.md }]}>
          <View style={styles.sheetHandle} />
          <View style={styles.sheetPromptRow}>
            <KilimDiamond size={12} color={c.fire[400]} />
            <Text style={styles.sheetPrompt}>TU DIZANÎ? · {t.flashcard.knowPrompt}</Text>
          </View>
          <View style={styles.actions}>
            <TouchableOpacity style={styles.dontKnowBtn} onPress={handleDontKnow} activeOpacity={0.85}>
              <View style={[styles.actionIcon, { backgroundColor: c.error }]}>
                <Ionicons name="refresh" size={18} color="#FFFFFF" />
              </View>
              <Text numberOfLines={1} adjustsFontSizeToFit style={styles.dontKnowText}>{t.flashcard.stillLearning}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.knowBtn} onPress={handleKnow} activeOpacity={0.85}>
              <View style={[styles.actionIcon, { backgroundColor: c.success }]}>
                <Ionicons name="checkmark" size={18} color="#FFFFFF" />
              </View>
              <Text numberOfLines={1} adjustsFontSizeToFit style={styles.knowText}>{t.flashcard.iKnow}</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      )}
    </View>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.cream[50] },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: SPACING.md, paddingTop: SPACING.md, gap: SPACING.sm },
  closeBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  progressBarBg: { flex: 1, height: 10, backgroundColor: c.gray[200], borderRadius: RADIUS.full, overflow: 'hidden' },
  progressBarFill: { height: '100%', borderRadius: RADIUS.full },
  counter: { fontSize: FONT_SIZE.sm, fontWeight: '600', color: c.gray[500], width: 45, textAlign: 'right' },
  cardArea: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: SPACING.lg },
  cardWrap: { width: '100%', height: 340 },
  card: {
    width: '100%', backgroundColor: c.white, borderRadius: RADIUS.xl,
    padding: SPACING.xl, justifyContent: 'center', alignItems: 'center',
    overflow: 'hidden', ...SHADOWS.md,
  },
  cardFace: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backfaceVisibility: 'hidden',
  },
  cardTopBar: { position: 'absolute', top: 0, left: 0, right: 0, height: 6 },
  cardSun: { position: 'absolute', top: '50%', marginTop: -85, opacity: 0.06 },
  cardCorner: { position: 'absolute', right: 14, bottom: 14, opacity: 0.18 },
  cardLabel: { fontSize: FONT_SIZE.sm, fontWeight: '700', color: c.gray[400], marginBottom: SPACING.sm, textTransform: 'uppercase', letterSpacing: 1.5 },
  cardWord: { fontSize: 40, fontWeight: '800', color: c.fire[600], textAlign: 'center' },
  genderBadge: { fontSize: FONT_SIZE.sm, color: c.gray[500], marginTop: SPACING.md, backgroundColor: c.gray[100], paddingHorizontal: SPACING.md, paddingVertical: 4, borderRadius: RADIUS.full },
  tapHintRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: SPACING.xl },
  tapHint: { fontSize: FONT_SIZE.sm, color: c.gray[300] },
  cardTranslation: { fontSize: 32, fontWeight: '700', color: c.midnight[800], textAlign: 'center' },
  cardPos: { fontSize: FONT_SIZE.sm, color: c.gray[400], marginTop: SPACING.sm, fontStyle: 'italic' },
  exampleBox: { marginTop: SPACING.lg, backgroundColor: c.cream[100], padding: SPACING.md, borderRadius: RADIUS.md, width: '100%' },
  exampleKu: { fontSize: FONT_SIZE.md, fontWeight: '600', color: c.fire[700], marginBottom: 4 },
  exampleEn: { fontSize: FONT_SIZE.sm, color: c.gray[600], fontStyle: 'italic' },
  actionSheet: {
    backgroundColor: c.white, borderTopLeftRadius: 28, borderTopRightRadius: 28,
    paddingHorizontal: SPACING.lg, paddingTop: SPACING.sm,
    shadowColor: c.black, shadowOffset: { width: 0, height: -6 }, shadowOpacity: 0.1, shadowRadius: 18, elevation: 12,
  },
  sheetHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: c.hairline, alignSelf: 'center', marginBottom: SPACING.md },
  sheetPromptRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginBottom: SPACING.md },
  sheetPrompt: { ...TYPOGRAPHY.kicker, color: c.fire[600] },
  actions: { flexDirection: 'row', gap: SPACING.md },
  dontKnowBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 8, backgroundColor: c.errorBg, paddingVertical: 14, borderRadius: RADIUS.lg, borderWidth: 1.5, borderColor: c.errorBorder, ...SHADOWS.sm },
  knowBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 8, backgroundColor: c.successBg, paddingVertical: 14, borderRadius: RADIUS.lg, borderWidth: 1.5, borderColor: c.successBorder, ...SHADOWS.sm },
  actionIcon: { width: 28, height: 28, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  dontKnowText: { fontSize: FONT_SIZE.sm, fontWeight: '700', color: c.error, flexShrink: 1 },
  knowText: { fontSize: FONT_SIZE.sm, fontWeight: '700', color: c.success, flexShrink: 1 },
  finishScreen: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: SPACING.xl },
  medalWrap: { width: 150, height: 150, justifyContent: 'center', alignItems: 'center', marginBottom: SPACING.lg },
  medalRays: { position: 'absolute', opacity: 0.55 },
  medal: { width: 96, height: 96, borderRadius: 48, justifyContent: 'center', alignItems: 'center' },
  finishTitle: { fontSize: FONT_SIZE.xxxl, fontWeight: '800', color: c.fire[600], letterSpacing: -0.5 },
  finishTitleEn: { fontSize: 11, fontWeight: '700', color: c.gray[500], textTransform: 'uppercase', letterSpacing: 2, marginTop: 2 },
  finishKilim: { marginVertical: SPACING.md, opacity: 0.9 },
  finishSub: { fontSize: FONT_SIZE.md, color: c.gray[500], marginBottom: SPACING.xl },
  finishStats: { flexDirection: 'row', gap: SPACING.md, marginBottom: SPACING.xl },
  fStatBox: { flex: 1, alignItems: 'center', backgroundColor: c.white, paddingVertical: SPACING.lg, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: c.gray[100], gap: 4, maxWidth: 110, ...SHADOWS.sm },
  fStatVal: { fontSize: FONT_SIZE.xxl, fontWeight: '800', color: c.midnight[800] },
  fStatLabel: { fontSize: FONT_SIZE.xs, color: c.gray[500], textTransform: 'uppercase', letterSpacing: 0.5 },
  finishBtn: { alignSelf: 'stretch' },
  speakerLayer: { ...StyleSheet.absoluteFillObject, zIndex: 20 },
  speakerBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: c.gray[50],
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: c.gray[200],
    zIndex: 20,
    shadowColor: c.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 2,
  },
  backgroundCard: {
    position: 'absolute',
    width: '100%',
    height: 340,
    backgroundColor: c.white,
    borderRadius: RADIUS.xl,
    padding: SPACING.xl,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: c.gray[100],
    transform: [{ scale: 0.95 }, { translateY: 12 }],
    opacity: 0.88,
    zIndex: 1,
  },
  activeCardContainer: {
    width: '100%',
    height: 340,
    zIndex: 10,
  },
  swipeIndicator: {
    position: 'absolute',
    top: 24,
    borderWidth: 3,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 12,
    paddingVertical: 6,
    zIndex: 30,
    backgroundColor: 'rgba(255,255,255,0.92)',
  },
  knowIndicator: {
    left: 24,
    borderColor: '#2E7D32',
    transform: [{ rotate: '-12deg' }],
  },
  dontKnowIndicator: {
    right: 24,
    borderColor: '#C62828',
    transform: [{ rotate: '12deg' }],
  },
  swipeIndicatorText: {
    fontSize: FONT_SIZE.lg,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
});
