import React, { useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, Modal, Pressable, ScrollView, ViewStyle } from 'react-native';
import Animated, {
  FadeIn, FadeInDown, cancelAnimation,
  useSharedValue, useAnimatedStyle, withRepeat, withSequence, withTiming, Easing,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { SPACING, RADIUS, FONT_SIZE, SHADOWS, TYPOGRAPHY, ThemeColors } from '../../theme';
import { useColors } from '../../theme/ThemeProvider';
import { useT } from '../../i18n/LanguageProvider';
import { useAmbientMotion } from '../../hooks/useAmbientMotion';
import { useAnnounce } from '../../hooks/useAnnounce';
import { useChrome } from '../../hooks/useChrome';
import { bilingualKicker } from '../../data/chrome';
import { KilimDiamond } from './KurdishDecorations';
import ModalBackdrop from './ModalBackdrop';

export interface CoachStep {
  title: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  /** Where the card sits on screen. Defaults to 'center'. */
  align?: 'top' | 'center' | 'bottom';
}

interface Props {
  visible: boolean;
  steps: CoachStep[];
  step: number;
  onNext: () => void;
  onSkip: () => void;
}

/** Icon tile with a radiating attention pulse to draw the eye. */
function PulsingIcon({ icon }: { icon: keyof typeof Ionicons.glyphMap }) {
  const c = useColors();
  const moving = useAmbientMotion();
  const p = useSharedValue(0);
  useEffect(() => {
    if (!moving) return;
    p.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1300, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: 0 }),
      ),
      -1,
      false,
    );
    return () => {
      cancelAnimation(p);
      p.value = 0;
    };
  }, [moving, p]);
  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + p.value * 0.7 }],
    opacity: moving ? 0.45 * (1 - p.value) : 0,
  }), [moving]);
  return (
    <View style={{ width: 48, height: 48, borderRadius: RADIUS.md, backgroundColor: c.fireSoft, justifyContent: 'center', alignItems: 'center' }}>
      <Animated.View style={[{ position: 'absolute', width: 48, height: 48, borderRadius: RADIUS.md, backgroundColor: c.fire[300] }, ringStyle]} />
      <Ionicons name={icon} size={26} color={c.fire[600]} />
    </View>
  );
}

/**
 * Lightweight first-run spotlight overlay. Dims the screen and shows a guidance
 * card; tapping anywhere advances. Built on reanimated (no extra dependency).
 */
export default function CoachMark({ visible, steps, step, onNext, onSkip }: Props) {
  const c = useColors();
  const t = useT();
  const chrome = useChrome();
  const styles = useMemo(() => makeStyles(c), [c]);
  const current = steps[Math.min(step, steps.length - 1)];
  // The first card is read out by the screen reader itself, as it enters the new
  // window. Later ones swap text under the learner's finger, so they are spoken.
  useAnnounce(visible && step > 0 && current ? `${current.title}. ${current.description}` : '');
  if (!visible || !current) return null;
  const isLast = step >= steps.length - 1;
  const align = current.align ?? 'center';

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onSkip} statusBarTranslucent>
      <View style={[styles.overlay, alignStyle[align]]}>
        <ModalBackdrop onPress={onNext} />
        <Animated.View key={step} entering={FadeInDown.duration(280)} style={styles.card} accessibilityViewIsModal onAccessibilityEscape={onSkip}>
          {/* The card's own text advances too: "tap anywhere" has to include it. */}
          <Pressable onPress={onNext} accessible={false} focusable={false} style={styles.content}>
            <View style={styles.head}>
              <PulsingIcon icon={current.icon} />
              {steps.length > 1 && <Text style={styles.counter}>{step + 1} / {steps.length}</Text>}
            </View>
            <View style={styles.kickerRow}>
              <KilimDiamond size={12} color={c.fire[400]} />
              <Text style={styles.kicker}>{bilingualKicker(chrome.coachKicker, t.coach.kicker).toUpperCase()}</Text>
            </View>
            <ScrollView style={styles.body} alwaysBounceVertical={false}>
              <Text style={styles.title} accessibilityRole="header">{current.title}</Text>
              <Text style={styles.description}>{current.description}</Text>
            </ScrollView>
          </Pressable>

          <View style={styles.footer}>
            <View style={styles.dots}>
              {steps.length > 1 && steps.map((_, i) => (
                <View key={i} style={[styles.dot, i === step && styles.dotActive]} />
              ))}
            </View>
            <View style={styles.actions}>
              {!isLast && (
                <Pressable onPress={onSkip} hitSlop={4} style={styles.skipBtn} accessibilityRole="button">
                  <Text style={styles.skipText} maxFontSizeMultiplier={1.8}>{t.common.skip}</Text>
                </Pressable>
              )}
              <Pressable onPress={onNext} style={styles.nextBtn} accessibilityRole="button">
                <Text style={styles.nextText} maxFontSizeMultiplier={1.8}>{isLast ? t.coach.gotIt : t.common.next}</Text>
              </Pressable>
            </View>
          </View>
        </Animated.View>
        <Animated.Text
          entering={FadeIn.delay(450).duration(400)}
          style={styles.tapHint}
          maxFontSizeMultiplier={1.8}
          accessible={false}
          importantForAccessibility="no"
          pointerEvents="none"
        >
          {t.coach.tapHint}
        </Animated.Text>
      </View>
    </Modal>
  );
}

const alignStyle: Record<'top' | 'center' | 'bottom', ViewStyle> = {
  top: { justifyContent: 'flex-start', paddingTop: 96 },
  center: { justifyContent: 'center' },
  bottom: { justifyContent: 'flex-end', paddingBottom: 110 },
};

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(2,6,23,0.6)', paddingHorizontal: SPACING.lg },
  card: { flexShrink: 1, backgroundColor: c.white, borderRadius: RADIUS.lg, padding: SPACING.lg, ...SHADOWS.lg },
  content: { flexShrink: 1 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  counter: { fontSize: FONT_SIZE.xs, fontWeight: '700', color: c.gray[500] },
  kickerRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: SPACING.md },
  kicker: { ...TYPOGRAPHY.kicker, color: c.fireText, flexShrink: 1 },
  // Only as tall as its text, and scrolls once large text would push the buttons off screen.
  body: { flexGrow: 0 },
  title: { fontSize: FONT_SIZE.lg, fontWeight: '800', color: c.midnight[800], marginTop: 4, marginBottom: 6 },
  description: { fontSize: FONT_SIZE.sm, color: c.gray[600], lineHeight: 22 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: SPACING.lg },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: c.gray[200] },
  dotActive: { backgroundColor: c.fire[500], width: 18 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  skipBtn: { minHeight: 44, minWidth: 44, justifyContent: 'center', alignItems: 'center', paddingHorizontal: SPACING.sm },
  skipText: { fontSize: FONT_SIZE.sm, fontWeight: '600', color: c.gray[500] },
  nextBtn: { minHeight: 44, justifyContent: 'center', backgroundColor: c.fireSolid, paddingHorizontal: SPACING.lg, borderRadius: RADIUS.md },
  nextText: { fontSize: FONT_SIZE.sm, fontWeight: '700', color: c.onAccent },
  tapHint: { textAlign: 'center', color: 'rgba(255,255,255,0.85)', fontSize: FONT_SIZE.xs, fontWeight: '600', marginTop: SPACING.md },
});
