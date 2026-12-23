import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { SPACING, RADIUS, FONT_SIZE, SHADOWS, ThemeColors } from '../../theme';
import { useColors } from '../../theme/ThemeProvider';
import { LARGE_CONTRAST, legibleOn } from '../../theme/contrast';
import { BadgeDef } from '../../data/badges';
import { badgeName } from '../../data/chrome';
import { useChrome } from '../../hooks/useChrome';
import { useLang } from '../../i18n/LanguageProvider';
import {
  KurdishSun,
  NewrozFlame,
  KurdishHorn,
  KurdishSahmaran,
  KurdishTreeOfLife,
  KurdishEagle,
  KurdishKilimChest,
} from './KurdishDecorations';
import AnimatedProgressBar from './AnimatedProgressBar';

interface Props {
  def: BadgeDef;
  earned: boolean;
  /**
   * How far a locked badge has come. Drawn as a small bar with its count, and
   * left out for a badge that is won in one go (a target of 1).
   */
  progress?: { current: number; target: number };
  index?: number;
}

/**
 * A single badge card shown in the ProfileScreen achievements section.
 * Earned badges show their full color, name, and traditional Kurdish motif;
 * unearned ones sit on a quiet surface with a lock icon, but stay fully legible:
 * they tell the learner what to aim for.
 */
export default function BadgeCard({ def, earned, progress, index = 0 }: Props) {
  const c = useColors();
  const { t, lang } = useLang();
  const chrome = useChrome();
  const styles = useMemo(() => makeStyles(c), [c]);

  const nameTaught = badgeName(chrome, def.id);
  const name = lang === 'tr' ? def.nameTr : def.nameEn;
  const desc = lang === 'tr' ? def.descTr : def.descEn;
  // White has to stand out on the badge colour, for the motif and the tick alike.
  const tint = legibleOn(def.color, '#FFFFFF', LARGE_CONTRAST);
  const toward = !earned && progress && progress.target > 1
    ? { current: Math.min(progress.current, progress.target), target: progress.target }
    : null;
  const spoken = t.badges.cardA11y(name, desc, earned);

  const renderMotif = () => {
    const size = 26;
    const color = '#FFFFFF';

    switch (def.motif) {
      case 'sun':
        return <KurdishSun size={size} color={color} animate={false} />;
      case 'fire':
        return <NewrozFlame size={size} animate={false} intensity={2} />;
      case 'horn':
        return <KurdishHorn size={size} color={color} />;
      case 'sahmaran':
        return <KurdishSahmaran size={size} color={color} />;
      case 'tree':
        return <KurdishTreeOfLife size={size} color={color} />;
      case 'eagle':
        return <KurdishEagle size={size} color={color} />;
      case 'kilim':
        return <KurdishKilimChest size={size} color={color} />;
      default:
        return <Ionicons name={def.icon as any} size={22} color={color} />;
    }
  };

  return (
    <Animated.View
      entering={FadeInUp.delay(index * 40).duration(300)}
      style={[styles.card, !earned && styles.cardLocked]}
      accessible
      accessibilityLabel={toward ? `${spoken}. ${t.badges.towardA11y(toward.current, toward.target)}` : spoken}
    >
      {/* Badge icon circle */}
      <View
        style={[
          styles.iconCircle,
          { backgroundColor: earned ? tint : c.gray[200] },
        ]}
      >
        {earned ? (
          renderMotif()
        ) : (
          <Ionicons name="lock-closed-outline" size={18} color={c.gray[400]} />
        )}
      </View>

      {/* Text */}
      <View style={styles.textWrap}>
        {nameTaught ? <Text style={[styles.nameKu, !earned && styles.locked]}>{nameTaught}</Text> : null}
        <Text style={[styles.name, !earned && styles.locked]}>{name}</Text>
        <Text style={styles.desc}>{desc}</Text>
        {toward && (
          // The label of the card speaks the count, and the bar would be a stop of its own on Android.
          <View style={styles.toward} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <AnimatedProgressBar progress={toward.current / toward.target} height={6} minFill={0.03} style={styles.towardBar} />
            <Text style={styles.towardCount}>{toward.current} / {toward.target}</Text>
          </View>
        )}
      </View>

      {/* Earned checkmark */}
      {earned && (
        <View style={[styles.check, { backgroundColor: tint }]}>
          <Ionicons name="checkmark" size={12} color="#FFFFFF" />
        </View>
      )}
    </Animated.View>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: c.white,
      borderRadius: RADIUS.lg,
      padding: SPACING.md,
      marginBottom: SPACING.sm,
      borderWidth: 1,
      borderColor: c.gray[100],
      gap: SPACING.md,
      ...SHADOWS.sm,
    },
    cardLocked: {
      backgroundColor: c.lockedBg,
      shadowOpacity: 0,
      elevation: 0,
    },
    iconCircle: {
      width: 48,
      height: 48,
      borderRadius: 24,
      justifyContent: 'center',
      alignItems: 'center',
      flexShrink: 0,
    },
    textWrap: { flex: 1 },
    nameKu: {
      fontSize: FONT_SIZE.xs,
      fontWeight: '800',
      color: c.fireText,
      letterSpacing: 0.3,
    },
    name: {
      fontSize: FONT_SIZE.md,
      fontWeight: '800',
      color: c.midnight[800],
      marginTop: 1,
    },
    locked: { color: c.lockedText },
    desc: {
      fontSize: FONT_SIZE.xs,
      color: c.gray[500],
      marginTop: 2,
      lineHeight: 16,
    },
    toward: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginTop: 6 },
    towardBar: { flex: 1, width: undefined },
    towardCount: { fontSize: FONT_SIZE.xs, fontWeight: '700', color: c.lockedText },
    check: {
      width: 22,
      height: 22,
      borderRadius: 11,
      justifyContent: 'center',
      alignItems: 'center',
      flexShrink: 0,
    },
  });
