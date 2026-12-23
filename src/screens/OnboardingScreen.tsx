import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View, Text, Pressable, ScrollView, StyleSheet, StatusBar, BackHandler, useWindowDimensions,
  NativeScrollEvent, NativeSyntheticEvent,
} from 'react-native';
import Animated, {
  cancelAnimation, useSharedValue, useAnimatedStyle, withRepeat, withTiming, withSequence, Easing,
} from 'react-native-reanimated';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, SPACING, RADIUS, FONT_SIZE, SHADOWS, TYPOGRAPHY, ThemeColors } from '../theme';
import { useColors } from '../theme/ThemeProvider';
import { legibleOn } from '../theme/contrast';
import { useLang } from '../i18n/LanguageProvider';
import { UiStrings } from '../i18n/types';
import { introSample } from '../i18n/content';
import { ChromeText, TaughtChrome } from '../data/chrome';
import { getTrack } from '../data/tracks';
import { useChrome } from '../hooks/useChrome';
import { useAmbientMotion } from '../hooks/useAmbientMotion';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { announce } from '../hooks/useAnnounce';
import { KurdishSun, NewrozFlame, MountainSilhouette, DotPattern } from '../components/ui/KurdishDecorations';
import Button from '../components/ui/Button';
import FirstStart from '../components/home/FirstStart';
import { haptics } from '../utils/haptics';
import UpperText from '../components/ui/UpperText';
import { CM_LESSON_KEY } from '../stores/onboardingStore';
import { useProgressStore } from '../stores/progressStore';

/** Where the app opens once the intro is over. */
export type OnboardingExit = 'home' | 'lesson' | 'placement' | 'profile';

interface Props {
  /** The learner asked for the intro again in Profile: slides only, nothing is asked. */
  replay: boolean;
  onComplete: (exit: OnboardingExit) => void;
}

export default function OnboardingScreen({ replay, onComplete }: Props) {
  if (replay) return <IntroSlides onClose={() => onComplete('profile')} onFinish={() => onComplete('home')} />;
  return (
    <FirstStart
      onDone={(to) => {
        // The first question must not wait behind a tour of the lesson screen:
        // whoever comes straight from here sees how a question works by answering it.
        if (to === 'lesson') AsyncStorage.setItem(CM_LESSON_KEY, 'true').catch(() => {});
        onComplete(to);
      }}
    />
  );
}

type HeroKind = 'welcome' | 'learn' | 'words' | 'stories' | 'streak';

// Visual configuration per slide. The gradient, accent and hero illustration are
// the same for every learner; the taught title comes from the chrome table and
// the localized label/description from the string catalogue (t.onboarding.slides),
// both index-aligned with this. White text lies on every gradient, so each starts
// at a shade that carries it.
const slideConfig: {
  hero: HeroKind;
  titleSlot: keyof TaughtChrome;
  gradient: [string, string];
  accent: string;
}[] = [
  { hero: 'welcome', titleSlot: 'onbTitle1', gradient: [COLORS.fire[700], COLORS.fire[900]], accent: COLORS.fire[600] },
  { hero: 'learn', titleSlot: 'onbTitle2', gradient: [COLORS.kurdish[700], COLORS.kurdish[900]], accent: COLORS.kurdish[600] },
  { hero: 'words', titleSlot: 'onbTitle3', gradient: ['#A8650C', '#7A4600'], accent: '#A8650C' },
  { hero: 'stories', titleSlot: 'onbTitle4', gradient: ['#B0243A', '#6B1220'], accent: '#A81E2E' },
  { hero: 'streak', titleSlot: 'onbTitle5', gradient: [COLORS.fire[700], '#5C2800'], accent: COLORS.fire[700] },
];

// Gentle vertical float applied to the hero illustration.
function FloatingHero({ moving, children }: { moving: boolean; children: React.ReactNode }) {
  const y = useSharedValue(0);
  useEffect(() => {
    if (!moving) return;
    y.value = withRepeat(
      withSequence(
        withTiming(-6, { duration: 2600, easing: Easing.inOut(Easing.quad) }),
        withTiming(0, { duration: 2600, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      false,
    );
    return () => {
      cancelAnimation(y);
      y.value = 0;
    };
  }, [moving, y]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return <Animated.View style={[{ width: '100%', alignItems: 'center' }, style]}>{children}</Animated.View>;
}

// Slowly rotating Kurdish sun with a breathing halo.
function RotatingSun({ size, moving }: { size: number; moving: boolean }) {
  const spin = useSharedValue(0);
  const pulse = useSharedValue(0);
  useEffect(() => {
    if (!moving) return;
    spin.value = withRepeat(withTiming(1, { duration: 48000, easing: Easing.linear }), -1, false);
    pulse.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.quad) }),
        withTiming(0, { duration: 2600, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      false,
    );
    return () => {
      cancelAnimation(spin);
      cancelAnimation(pulse);
      spin.value = 0;
      pulse.value = 0;
    };
  }, [moving, spin, pulse]);
  const sunStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.value * 360}deg` }] }));
  const haloStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + pulse.value * 0.14 }],
    opacity: 0.18 + pulse.value * 0.18,
  }));
  return (
    <View style={{ width: size, height: size, justifyContent: 'center', alignItems: 'center' }}>
      <Animated.View style={[{ position: 'absolute', backgroundColor: '#FFFFFF', width: size, height: size, borderRadius: size / 2 }, haloStyle]} />
      <Animated.View style={sunStyle}>
        <KurdishSun size={size * 0.8} color="rgba(255,255,255,0.96)" />
      </Animated.View>
    </View>
  );
}

type HeroStyles = ReturnType<typeof makeHeroStyles>;

interface PreviewProps {
  hs: HeroStyles;
  c: ThemeColors;
  t: UiStrings;
  cx: ChromeText;
  sample?: { word: string; gloss: string };
}

// A small exercise that can be answered, so the slide shows what a lesson does.
function LearnPreview({ hs, c, t, sample }: PreviewProps) {
  const [picked, setPicked] = useState<string | null>(null);
  const pv = t.onboarding.preview;
  if (!sample) return null;
  const pick = (option: string) => {
    setPicked(option);
    const right = option === sample.gloss;
    if (right) haptics.success(); else haptics.error();
    announce(right ? t.feedback.correct : `${t.feedback.wrong}. ${t.feedback.answerA11y(sample.gloss)}`);
  };
  return (
    <View style={hs.card}>
      <Text style={hs.kicker}>{pv.unitKicker}</Text>
      <Text style={hs.question}>{pv.question(sample.word)}</Text>
      {[pv.opt2, sample.gloss, pv.opt3].map((option) => {
        const right = picked !== null && option === sample.gloss;
        const wrong = picked === option && !right;
        return (
          <Pressable
            key={option}
            onPress={() => pick(option)}
            disabled={picked !== null}
            style={[hs.option, right && hs.optionCorrect, wrong && hs.optionWrong]}
            accessibilityRole="button"
            accessibilityState={{ disabled: picked !== null, selected: picked === option }}
            accessibilityLabel={option}
          >
            <Text style={[hs.optionText, right && { color: c.successText }, wrong && { color: c.error }]}>{option}</Text>
            {right || wrong ? (
              <Ionicons name={right ? 'checkmark-circle' : 'close-circle'} size={18} color={right ? c.successText : c.error} />
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

// A picture of a flashcard, both sides at once.
function WordsPreview({ hs, cx, sample }: PreviewProps) {
  if (!sample) return null;
  return (
    <View style={hs.flashcard} accessible accessibilityLabel={`${sample.word}, ${sample.gloss}`}>
      {cx.onbFlashLabel ? <Text style={hs.flashLabel}>{cx.onbFlashLabel}</Text> : null}
      <Text style={hs.flashWord}>{sample.word}</Text>
      <View style={hs.flashDivider} />
      <Text style={hs.flashGloss}>{sample.gloss}</Text>
    </View>
  );
}

// A picture of a story line with a tapped word.
function StoriesPreview({ hs, t, cx }: PreviewProps) {
  if (!cx.onbStoryWord) return null;
  return (
    <View
      style={hs.card}
      accessible
      accessibilityLabel={`${cx.onbStoryBefore}${cx.onbStoryWord}${cx.onbStoryAfter} ${cx.onbStoryWord}, ${t.onboarding.preview.storyGloss}`}
    >
      <Text style={hs.storyLine}>
        {cx.onbStoryBefore}<Text style={hs.storyWord}>{cx.onbStoryWord}</Text>{cx.onbStoryAfter}
      </Text>
      <View style={hs.tooltip}>
        <Text style={hs.tooltipKu}>{cx.onbStoryWord}</Text>
        <Text style={hs.tooltipEn}>{t.onboarding.preview.storyGloss}</Text>
      </View>
    </View>
  );
}

// Flame hero plus a streak counter pill.
function StreakPreview({ hs, t, cx, moving }: PreviewProps & { moving: boolean }) {
  return (
    <View style={{ alignItems: 'center' }} accessible accessibilityLabel={t.home.streakDays(7)}>
      <NewrozFlame size={118} intensity={3} animate={moving} />
      <View style={hs.streakPill}>
        <Text style={hs.streakNum}>7</Text>
        {cx.onbStreakLabel ? <Text style={hs.streakLabel}>{cx.onbStreakLabel}</Text> : null}
      </View>
    </View>
  );
}

function Hero({ kind, moving, ...preview }: PreviewProps & { kind: HeroKind; moving: boolean }) {
  switch (kind) {
    case 'welcome': return <RotatingSun size={176} moving={moving} />;
    case 'learn': return <LearnPreview {...preview} />;
    case 'words': return <WordsPreview {...preview} />;
    case 'stories': return <StoriesPreview {...preview} />;
    case 'streak': return <StreakPreview {...preview} moving={moving} />;
  }
}

/** The tour of the app: five slides to swipe or tap through. */
function IntroSlides({ onClose, onFinish }: { onClose: () => void; onFinish: () => void }) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const c = useColors();
  const { t, lang } = useLang();
  const cx = useChrome();
  const s = useMemo(() => makeStyles(c), [c]);
  const hs = useMemo(() => makeHeroStyles(c), [c]);
  const moving = useAmbientMotion();
  const reducedMotion = useReducedMotion();
  const activeTrack = useProgressStore((st) => st.activeTrack);
  const track = getTrack(activeTrack);
  const copy = useMemo(() => t.onboarding.slides({ id: activeTrack }), [t, activeTrack]);
  const sample = useMemo(() => introSample(track, lang), [track, lang]);
  const pager = useRef<ScrollView>(null);
  const [current, setCurrent] = useState(0);
  const slide = slideConfig[current];
  const isLast = current === slideConfig.length - 1;
  // Taught call to action first, gloss second. With the slot pending the gloss
  // stands alone instead of trailing a dangling dash.
  const startLabel = cx.onbStartCta ? `${cx.onbStartCta} — ${t.onboarding.start}` : t.onboarding.start;

  // A rotated or unfolded screen changes the width of a page, not which one is read.
  const shown = useRef(0);
  shown.current = current;
  useEffect(() => {
    pager.current?.scrollTo({ x: shown.current * width, animated: false });
  }, [width]);

  const goTo = useCallback((index: number) => {
    haptics.selection();
    setCurrent(index);
    pager.current?.scrollTo({ x: index * width, animated: !reducedMotion });
    announce(`${copy[index].label}. ${copy[index].description}`);
  }, [width, reducedMotion, copy]);

  const goBack = useCallback(() => {
    if (current > 0) return goTo(current - 1);
    haptics.selection();
    onClose();
  }, [current, goTo, onClose]);

  // Android's back button. This lies outside the navigator, so nothing else would
  // handle it and the app would close.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { goBack(); return true; });
    return () => sub.remove();
  }, [goBack]);

  const onSwiped = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.round(e.nativeEvent.contentOffset.x / width);
    if (index >= 0 && index < slideConfig.length) setCurrent(index);
  };

  return (
    <View style={s.container}>
      <StatusBar barStyle="light-content" />

      <View style={[s.topBar, { paddingTop: insets.top + SPACING.xs, backgroundColor: slide.gradient[0] }]}>
        <Pressable onPress={goBack} style={s.topBtn} accessibilityRole="button" accessibilityLabel={t.onboarding.goBack}>
          <Ionicons name="chevron-back" size={26} color="#FFFFFF" />
        </Pressable>
        {!isLast && (
          <Pressable onPress={() => { haptics.selection(); onClose(); }} style={s.topBtn} accessibilityRole="button">
            <Text style={s.skipText}>{t.common.skip}</Text>
          </Pressable>
        )}
      </View>

      <ScrollView
        ref={pager}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onSwiped}
        bounces={false}
        style={s.pager}
      >
        {slideConfig.map((cfg, i) => {
          const visible = i === current;
          const title = cx[cfg.titleSlot];
          return (
            <ScrollView
              key={cfg.hero}
              style={{ width }}
              contentContainerStyle={s.page}
              alwaysBounceVertical={false}
              // The pages beside this one are drawn too, and must not be read out.
              accessibilityElementsHidden={!visible}
              importantForAccessibility={visible ? 'auto' : 'no-hide-descendants'}
            >
              <LinearGradient colors={cfg.gradient} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={s.hero}>
                <View style={s.dotLayer} pointerEvents="none">
                  <DotPattern width={width} height={280} color="rgba(255,255,255,0.16)" spacing={26} />
                </View>
                <View style={s.mountainDecor} pointerEvents="none">
                  <MountainSilhouette width={width} height={76} color="rgba(0,0,0,0.10)" />
                </View>
                <FloatingHero moving={moving && visible}>
                  <Hero kind={cfg.hero} moving={moving && visible} hs={hs} c={c} t={t} cx={cx} sample={sample} />
                </FloatingHero>
              </LinearGradient>
              <View style={s.sheet}>
                {title ? <Text style={s.titleKu}>{title}</Text> : null}
                <UpperText style={[s.label, { color: legibleOn(cfg.accent, c.cream[50]) }]}>{copy[i].label}</UpperText>
                <Text style={s.description}>{copy[i].description}</Text>
              </View>
            </ScrollView>
          );
        })}
      </ScrollView>

      <View style={[s.footer, { paddingBottom: insets.bottom + SPACING.lg }]}>
        <View
          style={s.progress}
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel={t.common.progressA11y}
          accessibilityValue={{ min: 1, max: slideConfig.length, now: current + 1 }}
        >
          {slideConfig.map((cfg, i) => (
            <View key={cfg.hero} style={[s.segment, i <= current && { backgroundColor: slide.accent }, i === current && s.segmentActive]} />
          ))}
        </View>
        <Button
          label={isLast ? startLabel : t.common.continue}
          icon="arrow-forward"
          iconPosition="right"
          color={slide.accent}
          haptic={false}
          onPress={() => { if (isLast) { haptics.selection(); onFinish(); } else goTo(current + 1); }}
        />
      </View>
    </View>
  );
}

const makeHeroStyles = (c: ThemeColors) => StyleSheet.create({
  card: { width: '100%', maxWidth: 320, backgroundColor: c.white, borderRadius: RADIUS.lg, padding: SPACING.lg, ...SHADOWS.lg },
  kicker: { ...TYPOGRAPHY.kicker, color: c.fireText, marginBottom: 8 },
  question: { fontSize: FONT_SIZE.md, fontWeight: '700', color: c.midnight[800], marginBottom: SPACING.md },
  option: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: SPACING.sm, minHeight: 46, borderWidth: 2, borderColor: c.gray[200], borderRadius: RADIUS.md, paddingVertical: SPACING.sm, paddingHorizontal: SPACING.md, marginBottom: 8 },
  optionCorrect: { borderColor: c.success, backgroundColor: c.successBg },
  optionWrong: { borderColor: c.error, backgroundColor: c.errorBg },
  optionText: { flexShrink: 1, fontSize: FONT_SIZE.sm, fontWeight: '700', color: c.gray[600] },
  flashcard: { width: '100%', maxWidth: 270, minHeight: 188, backgroundColor: c.white, borderRadius: RADIUS.xl, padding: SPACING.xl, justifyContent: 'center', alignItems: 'center', ...SHADOWS.lg },
  flashLabel: { fontSize: 11, fontWeight: '700', color: c.gray[500], letterSpacing: 1.5, marginBottom: SPACING.sm },
  flashWord: { fontSize: 34, fontWeight: '800', color: c.fireText, textAlign: 'center' },
  flashDivider: { width: 40, height: 2, backgroundColor: c.gray[200], marginVertical: SPACING.md, borderRadius: 1 },
  flashGloss: { fontSize: FONT_SIZE.md, fontWeight: '600', color: c.gray[600], textAlign: 'center' },
  storyLine: { fontSize: 21, lineHeight: 32, color: c.midnight[800], fontWeight: '500' },
  storyWord: { color: c.highlightText, backgroundColor: c.highlightBg, fontWeight: '700' },
  tooltip: { alignSelf: 'flex-start', marginTop: SPACING.md, backgroundColor: '#0F172A', borderRadius: RADIUS.md, paddingVertical: 8, paddingHorizontal: SPACING.md, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  tooltipKu: { fontSize: FONT_SIZE.sm, fontWeight: '700', color: '#FFFFFF' },
  tooltipEn: { fontSize: FONT_SIZE.xs, color: 'rgba(255,255,255,0.85)', marginTop: 1 },
  streakPill: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, backgroundColor: 'rgba(0,0,0,0.2)', borderColor: 'rgba(255,255,255,0.3)', borderWidth: 1, borderRadius: RADIUS.full, paddingVertical: 8, paddingHorizontal: SPACING.lg, marginTop: SPACING.lg },
  streakNum: { fontSize: 28, fontWeight: '800', color: '#FFFFFF' },
  streakLabel: { fontSize: FONT_SIZE.sm, fontWeight: '600', color: '#FFFFFF' },
});

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.cream[50] },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: SPACING.sm },
  topBtn: { minWidth: 48, minHeight: 48, justifyContent: 'center', alignItems: 'center', paddingHorizontal: SPACING.sm },
  skipText: { color: '#FFFFFF', fontSize: FONT_SIZE.sm, fontWeight: '700' },

  pager: { flex: 1 },
  page: { flexGrow: 1 },
  hero: { flexGrow: 1, minHeight: 250, justifyContent: 'center', alignItems: 'center', paddingHorizontal: SPACING.lg, paddingTop: SPACING.md, paddingBottom: SPACING.xl, overflow: 'hidden' },
  dotLayer: { position: 'absolute', top: 0, left: 0, right: 0 },
  mountainDecor: { position: 'absolute', bottom: 0, left: 0, right: 0 },
  sheet: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: SPACING.lg, paddingTop: SPACING.lg, paddingBottom: SPACING.md },
  titleKu: { fontSize: 30, fontWeight: '800', color: c.midnight[800], letterSpacing: -0.5 },
  label: { fontSize: FONT_SIZE.sm, fontWeight: '700', letterSpacing: 1, marginTop: 4 },
  description: { fontSize: FONT_SIZE.md, color: c.gray[600], lineHeight: 24, marginTop: SPACING.md },

  footer: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: SPACING.lg, paddingTop: SPACING.sm },
  progress: { flexDirection: 'row', gap: 6, marginBottom: SPACING.md, alignSelf: 'center' },
  segment: { width: 22, height: 5, borderRadius: 3, backgroundColor: c.gray[300] },
  segmentActive: { width: 34 },
});
