import React, { useState, useCallback, useMemo, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, StatusBar, ScrollView, LayoutChangeEvent,
} from 'react-native';
import Animated, { FadeInUp, ZoomIn, useSharedValue, useAnimatedStyle, withSequence, withSpring } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation, useRoute, RouteProp, usePreventRemove } from '@react-navigation/native';
import { SPACING, RADIUS, FONT_SIZE, SHADOWS, TYPOGRAPHY, ThemeColors } from '../theme';
import { useTheme } from '../theme/ThemeProvider';
import { useLang } from '../i18n/LanguageProvider';
import { lessonTitle, exerciseExplanation, exercisePromptKu, resolveChoices, resolveTypedAnswer } from '../i18n/content';
import { useProgressStore } from '../stores/progressStore';
import { Exercise } from '../data/types';
import { Lang, UiStrings } from '../i18n/types';
import { getLessonById } from '../data/courses';
import { getOrderedExercisesForLesson, getLessonTeachCards } from '../data/exercises';
import { RootStackParamList } from '../navigation/AppNavigator';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { haptics } from '../utils/haptics';
import AnimatedProgressBar from '../components/ui/AnimatedProgressBar';
import Button from '../components/ui/Button';
import { KurdishSun, KilimBorder, NewrozFlame } from '../components/ui/KurdishDecorations';
import CoachMark, { CoachStep } from '../components/ui/CoachMark';
import EmptyState from '../components/ui/EmptyState';
import AnswerSheet from '../components/ui/AnswerSheet';
import CelebrationOverlay, { Celebration } from '../components/ui/CelebrationOverlay';
import { useCoachMarks } from '../hooks/useCoachMarks';
import { CM_LESSON_KEY } from '../stores/onboardingStore';
import MultipleChoiceExercise from '../components/exercises/MultipleChoiceExercise';
import TranslationExercise from '../components/exercises/TranslationExercise';
import MatchPairsExercise from '../components/exercises/MatchPairsExercise';
import TrueFalseExercise from '../components/exercises/TrueFalseExercise';
import FillBlankExercise from '../components/exercises/FillBlankExercise';
import WritingExercise from '../components/exercises/WritingExercise';
import { speakKurdish } from '../utils/speech';
import { playSound } from '../utils/sounds';
import PressableScale from '../components/ui/PressableScale';
import { AnswerMeta } from '../components/exercises/answerTypes';
import { displayAnswer } from '../utils/answers';
import { comboBonusXp, lessonScore, lessonXp } from '../utils/lessonScoring';
import { confirmDestructive } from '../utils/confirm';

const ENCOURAGEMENTS = [
  { ku: 'Aferîn!', en: 'Well done!', tr: 'Aferin!' },
  { ku: 'Bijî!', en: 'Bravo!', tr: 'Yaşa!' },
  { ku: 'Her bijî!', en: 'Way to go!', tr: 'Varol!' },
  { ku: 'Destxweş!', en: 'Congratulations!', tr: 'Tebrikler!' },
  { ku: 'Zîrek î!', en: 'You are smart!', tr: 'Zekisin!' },
  { ku: 'Nayab e!', en: 'Excellent!', tr: 'Mükemmel!' },
  { ku: 'Pir baş e!', en: 'Very good!', tr: 'Çok iyi!' },
];

type RoutePropType = RouteProp<RootStackParamList, 'Lesson'>;

const LESSON_COACH_CONFIG: { icon: CoachStep['icon']; align: CoachStep['align'] }[] = [
  { icon: 'bulb', align: 'center' },
  { icon: 'speedometer', align: 'top' },
];

const firstAnswer = (v: string | string[] | undefined): string => (Array.isArray(v) ? v[0] : v) ?? '';

/**
 * Kurmanji line (left) and its meaning (right) for the "needs review" list at
 * the end of a lesson, always in the learner's bridge language.
 */
function resolveMistakePair(ex: Exercise, lang: Lang, t: UiStrings): { ku: string; gloss: string } {
  if (ex.type === 'true_false') {
    return {
      ku: exercisePromptKu(ex, lang) ?? '',
      gloss: ex.correctAnswer === 'True' ? t.exercises.true : t.exercises.false,
    };
  }
  if (ex.type === 'match_pairs' && ex.pairs) {
    return {
      ku: ex.pairs.map((p) => p.ku).join(', '),
      gloss: ex.pairs.map((p) => (lang === 'tr' && p.tr ? p.tr : p.en)).join(', '),
    };
  }
  if (ex.questionKu) {
    const ku = exercisePromptKu(ex, lang) ?? ex.questionKu;
    const gloss = firstAnswer(lang === 'tr' && ex.correctAnswerTr !== undefined ? ex.correctAnswerTr : ex.correctAnswer);
    return { ku, gloss };
  }
  const ku = firstAnswer(ex.correctAnswer);
  const question = (lang === 'tr' ? ex.questionTr : ex.questionEn) || ex.questionEn || '';
  const match = question.match(/["'«“](.+?)["'»”]/);
  let gloss = match ? match[1] : question;
  if (!match) {
    gloss = gloss
      .replace(/Translate to Kurdish:\s*/i, '')
      .replace(/Kürtçeye çevir:\s*/i, '')
      .replace(/How do you say\s*/i, '')
      .replace(/\s*in Kurdish\??/i, '')
      .replace(/\s*Kürtçe nasıl denir\??/i, '')
      .replace(/Tamamla:\s*/i, '')
      .replace(/Complete:\s*/i, '');
  }
  return { ku, gloss };
}

export default function LessonScreen() {
  const navigation = useNavigation();
  const route = useRoute<RoutePropType>();
  const insets = useSafeAreaInsets();
  const { lessonId } = route.params;
  const lesson = getLessonById(lessonId);
  const exercises = useMemo(() => getOrderedExercisesForLesson(lessonId), [lessonId]);
  const { completeLesson } = useProgressStore();
  const { colors: c, scheme } = useTheme();
  const { t, lang } = useLang();
  const teachCards = useMemo(() => getLessonTeachCards(lessonId, lang), [lessonId, lang]);
  const styles = useMemo(() => makeStyles(c), [c]);
  const barStyle = scheme === 'dark' ? 'light-content' : 'dark-content';

  const [phase, setPhase] = useState<'teach' | 'practice'>(() => (teachCards.length >= 2 ? 'teach' : 'practice'));
  const [sessionExercises, setSessionExercises] = useState(() => exercises);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [isFinished, setIsFinished] = useState(false);
  const [xpAwarded, setXpAwarded] = useState(0);
  const [spellingNote, setSpellingNote] = useState<string | null>(null);
  const [headerHeight, setHeaderHeight] = useState(0);
  const [showFeedback, setShowFeedback] = useState(false);
  const [lastCorrect, setLastCorrect] = useState(false);
  const [celebrations, setCelebrations] = useState<Celebration[]>([]);
  const [mistakeExerciseIds, setMistakeExerciseIds] = useState<string[]>([]);

  // Combo system state
  const [comboCount, setComboCount] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [endedCombo, setEndedCombo] = useState(0);
  const [currentEncouragement, setCurrentEncouragement] = useState<{ ku: string; tr: string; en: string } | null>(null);

  // Guards against double taps: one verdict per question, one advance per verdict,
  // one completion per lesson.
  const answerLockRef = useRef(false);
  const finishedRef = useRef(false);
  const comboRef = useRef(0);

  // Combo pulse animation
  const comboPulse = useSharedValue(1);
  const comboPulseStyle = useAnimatedStyle(() => ({ transform: [{ scale: comboPulse.value }] }));

  const progress = exercises.length > 0 ? Math.min(1, correctCount / exercises.length) : 0;

  // Confirm before discarding an in-progress practice run (≥1 answer given, not
  // yet finished) — for the close button, the Android back button and gestures
  // alike. Teach phase / empty state / pre-first-answer exit freely.
  const hasProgress = phase === 'practice' && (currentIndex > 0 || showFeedback) && !isFinished;
  usePreventRemove(hasProgress, ({ data }) => {
    haptics.selection();
    confirmDestructive({
      title: t.lesson.quitTitle,
      message: t.lesson.quitMessage,
      cancelText: t.lesson.keepGoing,
      confirmText: t.lesson.quit,
      onConfirm: () => navigation.dispatch(data.action),
    });
  });

  const handleClose = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  const handleAnswer = useCallback((correct: boolean, meta?: AnswerMeta) => {
    if (answerLockRef.current) return;
    answerLockRef.current = true;
    setLastCorrect(correct);
    setSpellingNote(correct && meta?.spelling ? meta.spelling : null);
    setShowFeedback(true);
    if (correct) {
      playSound('correct');
      setCorrectCount((n) => n + 1);
      const next = comboRef.current + 1;
      comboRef.current = next;
      setComboCount(next);
      setMaxCombo((m) => Math.max(m, next));
      if (next >= 3) {
        setCurrentEncouragement(ENCOURAGEMENTS[Math.floor(Math.random() * ENCOURAGEMENTS.length)]);
        // Pulse the combo counter
        comboPulse.value = withSequence(
          withSpring(1.4, { damping: 6, stiffness: 220 }),
          withSpring(1, { damping: 10, stiffness: 180 }),
        );
      }
      setEndedCombo(0);
    } else {
      playSound('wrong');
      // Track which exercises were missed (for the score and the review list),
      // then re-queue the exercise so it must still be answered correctly.
      const id = sessionExercises[currentIndex]?.id;
      setMistakeExerciseIds((prev) => (id && !prev.includes(id) ? [...prev, id] : prev));
      setSessionExercises((prev) => [...prev, prev[currentIndex]]);
      const ended = comboRef.current;
      comboRef.current = 0;
      setComboCount(0);
      setEndedCombo(ended >= 3 ? ended : 0);
      setCurrentEncouragement(null);
    }
  }, [currentIndex, sessionExercises, comboPulse]);

  const handleNext = useCallback(() => {
    // Only advance once per answered question (a fast double tap would skip one).
    if (!answerLockRef.current) return;
    answerLockRef.current = false;
    haptics.medium();
    setShowFeedback(false);
    setEndedCombo(0);
    setSpellingNote(null);
    if (currentIndex + 1 >= sessionExercises.length) {
      if (finishedRef.current) return;
      finishedRef.current = true;
      playSound('success');
      const score = lessonScore(exercises.length, mistakeExerciseIds.length);
      const missedKu = mistakeExerciseIds
        .map((id) => exercises.find((e) => e.id === id))
        .filter((e): e is Exercise => !!e)
        .map((e) => resolveMistakePair(e, lang, t).ku);
      const result = completeLesson(lessonId, score, lessonXp(score, maxCombo), maxCombo, {
        taught: teachCards.map((card) => card.ku),
        missed: missedKu,
      });
      setXpAwarded(result.xpAwarded);
      setIsFinished(true);
      // Queue any milestone celebrations to play over the finish screen.
      const queued: Celebration[] = [];
      if (result.streakMilestone) queued.push({ kind: 'streak', tier: result.streakMilestone });
      if (result.leveledUp) queued.push({ kind: 'level', level: result.newLevel });
      result.newBadgeIds.forEach((badgeId) => queued.push({ kind: 'badge', badgeId }));
      setCelebrations(queued);
      if (queued.length === 0) haptics.success();
    } else {
      playSound('click');
      setCurrentIndex((i) => i + 1);
    }
  }, [currentIndex, sessionExercises.length, exercises, mistakeExerciseIds, maxCombo, lessonId, completeLesson, teachCards, lang, t]);

  const coach = useCoachMarks(CM_LESSON_KEY, LESSON_COACH_CONFIG.length, !!lesson && exercises.length > 0);
  const coachSteps = LESSON_COACH_CONFIG.map((cfg, i) => ({ ...cfg, ...t.lesson.coach[i] }));

  if (!lesson) {
    return (
      <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <EmptyState
          icon="school-outline"
          titleKu="Ders nehat dîtin"
          title={t.lesson.notFoundTitle}
          message={t.lesson.notFoundMessage}
          actionLabel={t.common.goBack}
          onAction={() => navigation.goBack()}
        />
      </View>
    );
  }

  if (exercises.length === 0) {
    return (
      <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <StatusBar barStyle={barStyle} />
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.closeBtn} accessibilityRole="button" accessibilityLabel={t.common.close}>
            <Ionicons name="close" size={28} color={c.gray[600]} />
          </TouchableOpacity>
          <View style={styles.progressBarBg}><View style={[styles.progressBarFill, { width: '100%' }]} /></View>
          <View style={{ width: 40 }} />
        </View>
        <EmptyState
          icon="construct-outline"
          titleKu="Di amadekirinê de"
          title={t.lesson.comingSoonTitle}
          message={t.lesson.comingSoonMessage(lessonTitle(lesson, lang))}
          actionLabel={t.common.goBack}
          onAction={() => navigation.goBack()}
        />
      </View>
    );
  }

  if (isFinished) {
    const finalScore = lessonScore(exercises.length, mistakeExerciseIds.length);
    const comboBonus = xpAwarded > 0 ? Math.min(comboBonusXp(maxCombo), xpAwarded) : 0;
    const messages = [
      { min: 0, text: t.lesson.finishMessages.min0, icon: 'refresh' as const },
      { min: 50, text: t.lesson.finishMessages.min50, icon: 'trending-up' as const },
      { min: 80, text: t.lesson.finishMessages.min80, icon: 'star' as const },
      { min: 100, text: t.lesson.finishMessages.min100, icon: 'checkmark-circle' as const },
    ];
    const msg = [...messages].reverse().find((m) => finalScore >= m.min)!;

    const hasCelebration = celebrations.length > 0;

    return (
      <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom, backgroundColor: hasCelebration ? '#020617' : c.cream[50] }]}>
        {hasCelebration ? (
          <CelebrationOverlay
            celebration={celebrations[0] ?? null}
            onDismiss={() => setCelebrations((q) => q.slice(1))}
          />
        ) : (
          <ScrollView style={styles.finishScrollView} contentContainerStyle={styles.finishScroll} showsVerticalScrollIndicator={false}>
            <Animated.View entering={ZoomIn.springify().damping(12)} style={styles.medalWrap}>
              <View style={styles.medalRays} pointerEvents="none">
                <KurdishSun size={110} color={c.fire[200]} />
              </View>
              <LinearGradient
                colors={[c.fire[400], c.fire[600], c.fire[800]]}
                start={{ x: 0.1, y: 0 }}
                end={{ x: 0.9, y: 1 }}
                style={styles.medal}
              >
                <Ionicons name={msg.icon} size={36} color="#FFFFFF" />
              </LinearGradient>
            </Animated.View>
            <Text style={styles.finishTitleKu}>Pîroz be!</Text>
            <Text style={styles.finishTitleEn}>{t.lesson.complete}</Text>
            <View style={styles.finishKilim} pointerEvents="none">
              <KilimBorder width={120} color={c.fire[300]} />
            </View>
            <Text style={styles.finishMessage}>{msg.text}</Text>
            {maxCombo >= 3 && (
              <Animated.View entering={ZoomIn.delay(300)} style={styles.finishComboBanner}>
                <NewrozFlame size={20} intensity={3} />
                <Text style={styles.finishComboText}>{t.lesson.maxCombo(maxCombo)}</Text>
              </Animated.View>
            )}
            {/* Lesson result: wrong exercises list */}
            {mistakeExerciseIds.length > 0 && (
              <Animated.View entering={FadeInUp.delay(400).duration(350)} style={styles.mistakesBox}>
                <Text style={styles.mistakesLabel}>{t.lesson.mistakesTitle}</Text>
                <ScrollView style={styles.mistakesScroll} nestedScrollEnabled showsVerticalScrollIndicator={false}>
                  {mistakeExerciseIds.slice(0, 5).map((id) => {
                    const ex = exercises.find((e) => e.id === id);
                    if (!ex) return null;
                    const pair = resolveMistakePair(ex, lang, t);
                    return (
                      <View key={id} style={styles.mistakeRow}>
                        <Text style={styles.mistakeKu}>{pair.ku}</Text>
                        <Text style={styles.mistakeEn}>{pair.gloss}</Text>
                      </View>
                    );
                  })}
                </ScrollView>
                {mistakeExerciseIds.length > 5 && (
                  <Text style={styles.mistakeMore}>{t.lesson.moreMistakes(mistakeExerciseIds.length - 5)}</Text>
                )}
              </Animated.View>
            )}
            <View style={styles.finishStats}>
              <View style={styles.statBox}>
                <Ionicons name="ribbon" size={18} color={c.fire[500]} />
                <Text style={styles.statValue}>{finalScore}%</Text>
                <Text style={styles.statLabel}>{t.lesson.scoreLabel}</Text>
              </View>
              <View style={styles.statBox}>
                <Ionicons name="checkmark-done" size={18} color={c.kurdish[500]} />
                <Text style={styles.statValue}>{exercises.length - mistakeExerciseIds.length}/{exercises.length}</Text>
                <Text style={styles.statLabel}>{t.lesson.correctLabel}</Text>
              </View>
              <View style={styles.statBox}>
                <Ionicons name="star" size={18} color={c.warning} />
                <Text style={styles.statValue}>+{xpAwarded}</Text>
                <Text style={styles.statLabel}>{t.lesson.xpLabel}</Text>
                {comboBonus > 0 && (
                  <Text style={styles.bonusText}>+{comboBonus} XP Bonus</Text>
                )}
              </View>
            </View>
            {xpAwarded === 0 && (
              <Text style={styles.replayHint}>{t.lesson.replayXpHint}</Text>
            )}
            <Button label={t.common.continue} icon="arrow-forward" iconPosition="right" onPress={() => navigation.goBack()} style={styles.finishBtn} />
          </ScrollView>
        )}
      </View>
    );
  }

  if (phase === 'teach') {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <StatusBar barStyle={barStyle} />
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.closeBtn} accessibilityRole="button" accessibilityLabel={t.lesson.closeIntroA11y}>
            <Ionicons name="close" size={28} color={c.gray[600]} />
          </TouchableOpacity>
          <Text style={styles.teachHeaderTitle} numberOfLines={1}>{lessonTitle(lesson, lang)}</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView contentContainerStyle={styles.teachScroll} showsVerticalScrollIndicator={false}>
          <Text style={styles.teachKicker}>{t.lesson.newWords}</Text>
          <Text style={styles.teachTitle}>{t.lesson.learnFirst}</Text>
          <Text style={styles.teachSub}>{t.lesson.learnFirstSub}</Text>
          {teachCards.map((card, i) => (
            <Animated.View key={`${card.ku}-${i}`} entering={FadeInUp.delay(i * 60).duration(300)}>
              {/* The slow-speech button is a sibling overlaid on the card, not a
                  child of it: a button inside a button is invalid on web and
                  makes the two presses fight on some Android versions. */}
              <View>
                <PressableScale
                  style={styles.teachCard}
                  onPress={() => {
                    haptics.selection();
                    speakKurdish(card.ku);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={t.lesson.hearA11y(card.ku)}
                >
                  <View style={styles.teachCardHeader}>
                    <Text style={styles.teachKu}>{card.ku}</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Ionicons name="volume-medium-outline" size={20} color={c.fire[500]} />
                      <View style={styles.teachSlowSpacer} />
                    </View>
                  </View>
                  <View style={styles.teachDivider} />
                  <Text style={styles.teachEn}>{card.en}</Text>
                </PressableScale>
                <TouchableOpacity
                  onPress={() => {
                    speakKurdish(card.ku, true);
                    haptics.light();
                  }}
                  style={styles.teachSlowBtn}
                  accessibilityRole="button"
                  accessibilityLabel={t.lesson.listenSlowA11y}
                >
                  <Ionicons name="volume-low-outline" size={18} color={c.fire[600]} />
                </TouchableOpacity>
              </View>
            </Animated.View>
          ))}
        </ScrollView>

        <View style={[styles.teachFooter, { paddingBottom: insets.bottom + SPACING.md }]}>
          <Button label={t.lesson.startPractice} icon="arrow-forward" iconPosition="right" onPress={() => setPhase('practice')} />
        </View>
      </View>
    );
  }

  const currentExercise = sessionExercises[currentIndex];
  // The exercise area starts below the safe area and the header; keyboard
  // avoidance inside it needs that distance to compute the real overlap.
  const keyboardOffset = insets.top + headerHeight;
  const onHeaderLayout = (e: LayoutChangeEvent) => setHeaderHeight(e.nativeEvent.layout.height);

  const renderExercise = () => {
    switch (currentExercise.type) {
      case 'multiple_choice':
        return <MultipleChoiceExercise exercise={currentExercise} onAnswer={handleAnswer} disabled={showFeedback} />;
      case 'translation':
        return <TranslationExercise exercise={currentExercise} onAnswer={handleAnswer} disabled={showFeedback} keyboardVerticalOffset={keyboardOffset} />;
      case 'match_pairs':
        return <MatchPairsExercise exercise={currentExercise} onAnswer={handleAnswer} disabled={showFeedback} />;
      case 'true_false':
        return <TrueFalseExercise exercise={currentExercise} onAnswer={handleAnswer} disabled={showFeedback} />;
      case 'fill_blank':
        return <FillBlankExercise exercise={currentExercise} onAnswer={handleAnswer} disabled={showFeedback} keyboardVerticalOffset={keyboardOffset} />;
      case 'writing':
        return <WritingExercise exercise={currentExercise} onAnswer={handleAnswer} disabled={showFeedback} keyboardVerticalOffset={keyboardOffset} />;
      default:
        return <Text>Unknown exercise type</Text>;
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle={barStyle} />
      <View style={styles.header} onLayout={onHeaderLayout}>
        <TouchableOpacity onPress={handleClose} style={styles.closeBtn} accessibilityRole="button" accessibilityLabel={t.lesson.closeLessonA11y}>
          <Ionicons name="close" size={28} color={c.gray[600]} />
        </TouchableOpacity>
        <View style={styles.progressBarBg}>
          <AnimatedProgressBar progress={progress} height={10} fillColor={c.fire[500]} minFill={0.02} />
        </View>
        {comboCount >= 3 && (
          <Animated.View entering={ZoomIn.duration(200)} style={[styles.headerCombo, comboPulseStyle]}>
            <NewrozFlame size={16} intensity={2} />
            <Text style={styles.headerComboText}>{comboCount}</Text>
          </Animated.View>
        )}
        <Text style={styles.counterText}>{currentIndex + 1}/{sessionExercises.length}</Text>
      </View>

      <View style={[styles.exerciseArea, { paddingBottom: showFeedback ? 0 : Math.max(12, insets.bottom) }]} key={`${currentIndex}-${currentExercise.id}`}>
        {renderExercise()}
      </View>

      {showFeedback && (
        <AnswerSheet correct={lastCorrect} bottomInset={insets.bottom}>
          {lastCorrect && comboCount >= 3 && currentEncouragement && (
            <Animated.View entering={FadeInUp.duration(350)} style={styles.comboBanner}>
              <NewrozFlame size={44} intensity={3} />
              <View style={styles.comboInfo}>
                <Text style={styles.comboKicker}>{t.lesson.comboKicker(comboCount)}</Text>
                <Text style={styles.comboWordKu}>{currentEncouragement.ku}</Text>
                <Text style={styles.comboWordTranslation}>
                  {lang === 'tr' ? currentEncouragement.tr : currentEncouragement.en}
                </Text>
              </View>
            </Animated.View>
          )}
          {lastCorrect && spellingNote && (
            <View style={styles.correctAnswerBox}>
              <Text style={styles.correctAnswerLabel}>{t.lesson.spellingLabel}</Text>
              <Text style={styles.correctAnswerText}>{spellingNote}</Text>
              <Text style={styles.spellingHint}>{t.lesson.spellingHint}</Text>
            </View>
          )}
          {!lastCorrect && (
            <View style={styles.correctAnswerBox}>
              {endedCombo >= 3 && (
                <Animated.View entering={FadeInUp.duration(300)} style={styles.comboBrokenBadge}>
                  <Ionicons name="flame-outline" size={14} color={c.gray[400]} />
                  <Text style={styles.comboBrokenText}>{t.lesson.comboBroke(endedCombo)}</Text>
                </Animated.View>
              )}
              <Text style={styles.correctAnswerLabel}>BERSIVA RAST · {t.exercises.correctAnswer}</Text>
              <Text style={styles.correctAnswerText}>
                {(() => {
                  // Show the correct answer in the active language and exercise shape:
                  // true/false → localized label; multiple-choice → resolved option;
                  // typed (translation/fill) → Kurmanji answer (or TR gloss).
                  if (currentExercise.type === 'true_false') {
                    return currentExercise.correctAnswer === 'True' ? t.exercises.true : t.exercises.false;
                  }
                  if (currentExercise.type === 'multiple_choice' || currentExercise.type === 'match_pairs') {
                    const { correct } = resolveChoices(currentExercise, lang);
                    return Array.isArray(correct) ? correct.join(', ') : correct;
                  }
                  return displayAnswer(resolveTypedAnswer(currentExercise, lang));
                })()}
              </Text>
            </View>
          )}
          {currentExercise.explanation && (
            <Text style={styles.explanationText}>{exerciseExplanation(currentExercise, lang)}</Text>
          )}
          <Button label={t.common.continue} icon="arrow-forward" iconPosition="right" color={lastCorrect ? c.success : c.error} onPress={handleNext} />
        </AnswerSheet>
      )}

      <CoachMark
        visible={coach.visible && !showFeedback}
        steps={coachSteps}
        step={coach.step}
        onNext={coach.next}
        onSkip={coach.skip}
      />
    </View>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.cream[50] },
  header: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: SPACING.md,
    paddingTop: SPACING.md, paddingBottom: SPACING.sm, gap: SPACING.sm,
  },
  closeBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  progressBarBg: { flex: 1, height: 10, backgroundColor: c.gray[200], borderRadius: RADIUS.full, overflow: 'hidden' },
  progressBarFill: { height: '100%', backgroundColor: c.fire[500], borderRadius: RADIUS.full },
  counterText: { fontSize: FONT_SIZE.sm, fontWeight: '600', color: c.gray[500], width: 40, textAlign: 'right' },

  teachHeaderTitle: { flex: 1, textAlign: 'center', fontSize: FONT_SIZE.lg, fontWeight: '700', color: c.midnight[800] },
  teachScroll: { paddingHorizontal: SPACING.lg, paddingTop: SPACING.md, paddingBottom: SPACING.lg },
  teachKicker: { ...TYPOGRAPHY.kicker, color: c.fire[600] },
  teachTitle: { fontSize: FONT_SIZE.xxl, fontWeight: '800', color: c.midnight[800], letterSpacing: -0.5, marginTop: 2 },
  teachSub: { fontSize: FONT_SIZE.sm, color: c.gray[500], marginTop: 4, marginBottom: SPACING.lg, lineHeight: 20 },
  teachCard: {
    backgroundColor: c.white, borderRadius: RADIUS.lg, padding: SPACING.lg, marginBottom: SPACING.sm,
    borderWidth: 1, borderColor: c.gray[100], ...SHADOWS.sm,
  },
  teachCardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  teachSlowSpacer: { width: 30, height: 30 },
  teachSlowBtn: {
    position: 'absolute', top: SPACING.lg, right: SPACING.lg,
    width: 30, height: 30, borderRadius: 15, backgroundColor: c.cream[100],
    justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: c.gray[200],
  },
  teachKu: { fontSize: 24, fontWeight: '800', color: c.fire[600] },
  teachDivider: { width: 28, height: 2, backgroundColor: c.gray[200], borderRadius: 1, marginVertical: SPACING.sm },
  teachEn: { fontSize: FONT_SIZE.md, fontWeight: '500', color: c.gray[700] },
  teachFooter: { paddingHorizontal: SPACING.lg, paddingTop: SPACING.sm },
  exerciseArea: { flex: 1, paddingHorizontal: SPACING.lg, paddingTop: SPACING.lg },
  correctAnswerBox: { backgroundColor: c.white, padding: SPACING.md, borderRadius: RADIUS.md, marginBottom: SPACING.sm, borderLeftWidth: 3, borderLeftColor: c.gray[300] },
  correctAnswerLabel: { fontSize: 10, fontWeight: '700', color: c.gray[500], letterSpacing: 1, marginBottom: 4 },
  correctAnswerText: { fontSize: FONT_SIZE.lg, fontWeight: '800', color: c.midnight[800] },
  spellingHint: { fontSize: FONT_SIZE.sm, color: c.gray[600], marginTop: 6, lineHeight: 18 },
  replayHint: { fontSize: FONT_SIZE.sm, color: c.gray[500], textAlign: 'center', marginBottom: SPACING.md },
  explanationText: { fontSize: FONT_SIZE.sm, color: c.gray[600], marginBottom: SPACING.md, lineHeight: 20, backgroundColor: c.tintSoft, padding: SPACING.md, borderRadius: RADIUS.md },
  finishScreen: { width: '100%', alignItems: 'center' },
  finishScrollView: { flex: 1, width: '100%' },
  finishScroll: { flexGrow: 1, alignItems: 'center', paddingHorizontal: SPACING.lg, paddingTop: SPACING.sm, paddingBottom: SPACING.lg },
  medalWrap: { width: 110, height: 110, justifyContent: 'center', alignItems: 'center', marginBottom: SPACING.xs },
  medalRays: { position: 'absolute', opacity: 0.55 },
  medal: { width: 70, height: 70, borderRadius: 35, justifyContent: 'center', alignItems: 'center', ...SHADOWS.md },
  finishTitleKu: { fontSize: FONT_SIZE.xxl, fontWeight: '800', color: c.fire[600], letterSpacing: -0.5 },
  finishTitleEn: { fontSize: 10, fontWeight: '700', color: c.gray[500], textTransform: 'uppercase', letterSpacing: 2, marginTop: 1 },
  finishKilim: { marginVertical: SPACING.xs, opacity: 0.9 },
  finishMessage: { fontSize: FONT_SIZE.sm, color: c.gray[600], textAlign: 'center', marginBottom: SPACING.md },
  finishStats: { flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.md, alignSelf: 'stretch', justifyContent: 'center' },
  statBox: { flex: 1, alignItems: 'center', backgroundColor: c.white, paddingVertical: SPACING.md, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: c.gray[100], gap: 2, ...SHADOWS.sm, maxWidth: 100 },
  statValue: { fontSize: FONT_SIZE.lg, fontWeight: '800', color: c.midnight[800] },
  statLabel: { fontSize: 10, color: c.gray[500], textTransform: 'uppercase', letterSpacing: 0.5 },
  finishBtn: { alignSelf: 'stretch', marginTop: 'auto' },

  // Lesson result: wrong exercises (theme-aware colors)
  mistakesBox: {
    alignSelf: 'stretch', backgroundColor: c.white, borderRadius: RADIUS.lg,
    borderWidth: 1, borderColor: c.gray[200], padding: SPACING.sm, marginBottom: SPACING.md,
    ...SHADOWS.sm,
  },
  mistakesScroll: { maxHeight: 85 },
  mistakesLabel: { fontSize: 10, fontWeight: '800', color: c.fire[600], letterSpacing: 1, marginBottom: SPACING.sm },
  mistakeRow: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.sm,
    paddingVertical: 8, borderTopWidth: 1, borderTopColor: c.gray[100],
  },
  mistakeKu: { fontSize: FONT_SIZE.md, fontWeight: '800', color: c.midnight[800], flex: 1 },
  mistakeEn: { fontSize: FONT_SIZE.xs, color: c.gray[500], flex: 1, textAlign: 'right', fontStyle: 'italic' },
  mistakeMore: { fontSize: FONT_SIZE.xs, color: c.fire[600], fontWeight: '700', marginTop: SPACING.sm, textAlign: 'center' },

  headerCombo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.fireSoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: c.fireSoftBorder,
    gap: 2,
    marginHorizontal: 4,
  },
  headerComboText: { fontSize: 13, fontWeight: '800', color: c.fire[600] },
  comboBanner: { flexDirection: 'row', alignItems: 'center', backgroundColor: c.white, padding: SPACING.md, borderRadius: RADIUS.lg, borderLeftWidth: 4, borderLeftColor: c.fire[500], gap: SPACING.md, marginBottom: SPACING.md, ...SHADOWS.sm },
  comboInfo: { flex: 1 },
  comboKicker: { fontSize: 9, fontWeight: '800', color: c.fire[600], letterSpacing: 1 },
  comboWordKu: { fontSize: 24, fontWeight: '800', color: c.midnight[800], marginTop: 2 },
  comboWordTranslation: { fontSize: FONT_SIZE.xs, color: c.gray[500], fontStyle: 'italic', marginTop: 1 },
  comboBrokenBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', backgroundColor: c.gray[50], paddingHorizontal: 8, paddingVertical: 4, borderRadius: RADIUS.full, borderWidth: 1, borderColor: c.gray[200], marginBottom: 8 },
  comboBrokenText: { fontSize: 10, fontWeight: '700', color: c.gray[400], letterSpacing: 0.5 },
  finishComboBanner: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, backgroundColor: c.fireSoft, paddingHorizontal: SPACING.md, paddingVertical: 10, borderRadius: RADIUS.md, borderWidth: 1, borderColor: c.fireSoftBorder, marginBottom: SPACING.lg },
  finishComboText: { fontSize: FONT_SIZE.md, fontWeight: '800', color: c.fire[700] },
  bonusText: {
    fontSize: 9,
    fontWeight: '800',
    color: c.successText,
    backgroundColor: c.successBg,
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: RADIUS.sm,
    marginTop: 2,
    overflow: 'hidden',
  },
});
