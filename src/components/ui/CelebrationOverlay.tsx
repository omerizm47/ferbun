import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Modal, Platform, Pressable, ScrollView, StatusBar, useWindowDimensions } from 'react-native';
import Animated, { ZoomIn, FadeIn } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '../../theme/ThemeProvider';
import { LARGE_CONTRAST, legibleOn } from '../../theme/contrast';
import { useLang } from '../../i18n/LanguageProvider';
import { SPACING, FONT_SIZE, SHADOWS, TYPOGRAPHY } from '../../theme';
import type { ActivityResult, StreakLevel } from '../../stores/progressStore';
import {
  KurdishSun,
  KilimBorder,
  NewrozFlame,
  KurdishHorn,
  KurdishSahmaran,
  KurdishTreeOfLife,
  KurdishEagle,
  KurdishKilimChest,
} from './KurdishDecorations';
import { haptics } from '../../utils/haptics';
import Button from './Button';
import ModalBackdrop from './ModalBackdrop';
import UpperText from './UpperText';
import { ALL_BADGES } from '../../data/badges';
import { useChrome } from '../../hooks/useChrome';

export type Celebration =
  | { kind: 'level'; level: number }
  /** `badgeId` is the badge that comes with the tier: both are won on days 3, 7 and 30. */
  | { kind: 'streak'; tier: StreakLevel; badgeId?: string }
  /** `more` holds the other badges the same activity won. */
  | { kind: 'badge'; badgeId: string; more?: string[] };

/**
 * What to celebrate after an activity, in the order to show it. One screen for
 * each thing that happened: a streak tier takes its own badge along, and badges
 * won together share one. Queue these and show the first until it is dismissed.
 */
export function celebrationsFor(
  result: Pick<ActivityResult, 'streakMilestone' | 'leveledUp' | 'newLevel' | 'newBadgeIds'>,
): Celebration[] {
  const queue: Celebration[] = [];
  let badgeIds = result.newBadgeIds;
  if (result.streakMilestone) {
    const badgeId = badgeIds.find((id) => id === `streak_${result.streakMilestone?.min}`);
    badgeIds = badgeIds.filter((id) => id !== badgeId);
    queue.push({ kind: 'streak', tier: result.streakMilestone, ...(badgeId && { badgeId }) });
  }
  if (result.leveledUp) queue.push({ kind: 'level', level: result.newLevel });
  const [first, ...more] = badgeIds;
  if (first) queue.push({ kind: 'badge', badgeId: first, ...(more.length > 0 && { more }) });
  return queue;
}

/**
 * How long a celebration stays up whatever is tapped. A double tap on one is
 * then a single dismissal, and never swallows the next one before it was seen.
 */
const DISMISS_GUARD_MS = 500;

/**
 * Android gives a new window the status bar icons of the moment it opens, so
 * the light ones have to be in place on the screen below before it does.
 */
const STATUS_BAR_LEAD_MS = Platform.OS === 'android' ? 50 : 0;

/** The medal with its rays, which give way before the words do when large text needs the height. */
const MEDAL_SIZE = 104;
const RAYS_SIZE = 220;

interface Props {
  celebration: Celebration | null;
  onDismiss: () => void;
}

/**
 * Full-screen reward moment shown when a lesson pushes the learner over a
 * threshold — a new level or a new streak tier. Reuses the Newroz-sun medal
 * language (ray-burst behind a gradient emblem + kilim accent) so the milestone
 * feels crafted and on-brand. Leads with the taught-language congratulation.
 */
export default function CelebrationOverlay({ celebration, onDismiss }: Props) {
  const c = useColors();
  const { t, lang } = useLang();
  const chrome = useChrome();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [raysRoom, setRaysRoom] = useState(RAYS_SIZE);

  // Stable identity per milestone so a queued second celebration (e.g. a streak
  // tier right after a level-up) re-mounts the animated content — replaying the
  // ZoomIn burst — and re-fires the haptic, instead of silently swapping text.
  const celebKey = celebration
    ? celebration.kind === 'level'
      ? `level:${celebration.level}`
      : celebration.kind === 'streak'
      ? `streak:${celebration.tier.label}`
      : `badge:${celebration.badgeId}`
    : null;

  const active = celebration !== null;
  const [open, setOpen] = useState(STATUS_BAR_LEAD_MS === 0);
  useEffect(() => {
    if (!active || STATUS_BAR_LEAD_MS === 0) return;
    const timer = setTimeout(() => setOpen(true), STATUS_BAR_LEAD_MS);
    return () => {
      clearTimeout(timer);
      setOpen(false);
    };
  }, [active]);

  const canDismiss = useRef(false);
  useEffect(() => {
    if (!celebKey) return;
    haptics.success();
    canDismiss.current = false;
    const timer = setTimeout(() => { canDismiss.current = true; }, DISMISS_GUARD_MS);
    return () => clearTimeout(timer);
  }, [celebKey]);

  const dismiss = () => {
    if (!canDismiss.current) return;
    canDismiss.current = false;
    onDismiss();
  };

  if (!celebration) return null;

  const tierName = (label: string): string => {
    switch (label) {
      case 'Candle': return t.profile.tiers.candle;
      case 'Spark': return t.profile.tiers.spark;
      case 'Campfire': return t.profile.tiers.campfire;
      case 'Bonfire': return t.profile.tiers.bonfire;
      case 'Newroz Fire': return t.profile.tiers.newrozFire;
      default: return label;
    }
  };

  const badgeOf = (id: string) => ALL_BADGES.find((b) => b.id === id);
  const badgeName = (id: string): string => {
    const badge = badgeOf(id);
    return badge ? (lang === 'tr' ? badge.nameTr : badge.nameEn) : '';
  };

  let overline = '';
  let detail = '';
  let extra = '';
  let badgeColor = c.fire[600];
  if (celebration.kind === 'level') {
    overline = t.celebration.levelUp;
    detail = t.celebration.reachedLevel(celebration.level);
  } else if (celebration.kind === 'streak') {
    overline = t.celebration.newStreakTier;
    detail = tierName(celebration.tier.label);
    if (celebration.badgeId) extra = `${t.celebration.newBadge}: ${badgeName(celebration.badgeId)}`;
  } else {
    const all = [celebration.badgeId, ...(celebration.more ?? [])];
    overline = all.length > 1 ? t.celebration.newBadges : t.celebration.newBadge;
    detail = all.map(badgeName).join('\n');
    badgeColor = legibleOn(badgeOf(celebration.badgeId)?.color ?? c.fire[600], '#FFFFFF', LARGE_CONTRAST);
  }

  const renderMedalContent = () => {
    const size = 56;
    const color = '#FFFFFF';
    if (celebration.kind === 'level') return <Ionicons name="star" size={size} color={color} />;
    if (celebration.kind === 'streak') return <Ionicons name="flame" size={size} color={color} />;
    const badge = badgeOf(celebration.badgeId);
    if (!badge) return <Ionicons name="ribbon" size={size} color={color} />;
    switch (badge.motif) {
      case 'sun': return <KurdishSun size={size} color={color} animate={false} />;
      case 'fire': return <NewrozFlame size={size} animate={false} intensity={2} />;
      case 'horn': return <KurdishHorn size={size} color={color} />;
      case 'sahmaran': return <KurdishSahmaran size={size} color={color} />;
      case 'tree': return <KurdishTreeOfLife size={size} color={color} />;
      case 'eagle': return <KurdishEagle size={size} color={color} />;
      case 'kilim': return <KurdishKilimChest size={size} color={color} />;
      default: return <Ionicons name={badge.icon as any} size={size} color={color} />;
    }
  };

  return (
    <>
      <StatusBar barStyle="light-content" />
      <Modal visible={open} transparent animationType="fade" statusBarTranslucent onRequestClose={dismiss}>
        <View
          style={[styles.overlay, { paddingTop: insets.top + SPACING.sm, paddingBottom: insets.bottom + SPACING.sm }]}
          accessibilityViewIsModal
          onAccessibilityEscape={dismiss}
        >
          <ModalBackdrop onPress={dismiss} />
          <Animated.View key={celebKey} entering={ZoomIn.springify().damping(13)} style={styles.center} pointerEvents="box-none">
            {/* Lets touches through to the backdrop: tapping the medal closes it too. */}
            <View style={styles.medalWrap} pointerEvents="none" onLayout={(e) => setRaysRoom(e.nativeEvent.layout.height)}>
              <View style={styles.rays} importantForAccessibility="no-hide-descendants">
                <KurdishSun size={Math.min(raysRoom, width * 0.6)} color={c.fire[300]} />
              </View>
              <LinearGradient
                colors={[badgeColor, badgeColor, '#3D1700']}
                start={{ x: 0.1, y: 0 }}
                end={{ x: 0.9, y: 1 }}
                style={[styles.medal, SHADOWS.lg]}
              >
                {renderMedalContent()}
              </LinearGradient>
            </View>

            {/* Several badges in large text can be more than a small screen holds: they scroll, and the button stays. */}
            <ScrollView style={styles.scroll} alwaysBounceVertical={false}>
              {/* A tap on the words closes it like a tap beside them. */}
              <Pressable onPress={dismiss} accessible={false} focusable={false}>
                {/* One spoken element: the headline alone would not say what was won. */}
                <View style={styles.words} accessible accessibilityRole="header" accessibilityLabel={[chrome.congratsTitle, overline, detail.replace(/\n/g, ', '), extra].filter(Boolean).join('. ')}>
                  <UpperText style={styles.overline} maxFontSizeMultiplier={1.8}>{overline}</UpperText>
                  {chrome.congratsTitle ? (
                    <Text style={styles.title} maxFontSizeMultiplier={1.5}>{chrome.congratsTitle}</Text>
                  ) : null}
                  <View style={styles.kilim}>
                    <KilimBorder width={120} color={c.fire[300]} />
                  </View>
                  <Text style={styles.detail} maxFontSizeMultiplier={2}>{detail}</Text>
                  {extra ? <Text style={styles.extra} maxFontSizeMultiplier={2}>{extra}</Text> : null}
                </View>
              </Pressable>
            </ScrollView>

            <Animated.View entering={FadeIn.delay(220).duration(360)} style={styles.btnWrap}>
              {/* No haptic of its own: when another celebration is queued, that one brings its own. */}
              <Button
                label={chrome.continueCta || t.common.continue}
                accessibilityLabel={chrome.continueCta ? `${chrome.continueCta}, ${t.common.continue}` : undefined}
                icon="arrow-forward"
                iconPosition="right"
                onPress={dismiss}
                haptic={false}
              />
            </Animated.View>
          </Animated.View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: SPACING.xl, backgroundColor: 'rgba(2,6,23,0.92)' },
  center: { alignItems: 'center', alignSelf: 'stretch', flexShrink: 1 },
  // Shrinks a thousand times as readily as the words, so those only scroll once the rays are gone.
  medalWrap: { width: RAYS_SIZE, height: RAYS_SIZE, minHeight: MEDAL_SIZE, flexShrink: 1000, justifyContent: 'center', alignItems: 'center', marginBottom: SPACING.md },
  rays: { position: 'absolute', opacity: 0.6 },
  medal: { width: MEDAL_SIZE, height: MEDAL_SIZE, borderRadius: MEDAL_SIZE / 2, justifyContent: 'center', alignItems: 'center' },
  scroll: { alignSelf: 'stretch', flexGrow: 0, flexShrink: 1, marginBottom: SPACING.xl },
  words: { alignItems: 'center' },
  overline: { ...TYPOGRAPHY.kicker, letterSpacing: 2, color: 'rgba(255,255,255,0.85)', textAlign: 'center' },
  title: { fontSize: FONT_SIZE.xxxl, fontWeight: '800', letterSpacing: -0.5, marginTop: 4, color: '#FFFFFF', textAlign: 'center' },
  kilim: { marginVertical: SPACING.md, opacity: 0.95 },
  detail: { fontSize: FONT_SIZE.lg, fontWeight: '700', color: '#FFFFFF', textAlign: 'center' },
  extra: { fontSize: FONT_SIZE.md, fontWeight: '600', color: 'rgba(255,255,255,0.85)', textAlign: 'center', marginTop: SPACING.sm },
  btnWrap: { alignSelf: 'stretch' },
});
