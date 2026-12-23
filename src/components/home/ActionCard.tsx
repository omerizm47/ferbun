import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SPACING, RADIUS, FONT_SIZE, SHADOWS, TYPOGRAPHY, ThemeColors } from '../../theme';
import { useColors } from '../../theme/ThemeProvider';
import { useTightText } from '../../theme/useTightText';
import { legibleOn, solidPair } from '../../theme/contrast';
import { haptics } from '../../utils/haptics';
import MotifTile from '../ui/MotifTile';
import PressableScale from '../ui/PressableScale';

interface Props {
  icon: keyof typeof Ionicons.glyphMap;
  /** Accent of the card, as '#RRGGBB'. */
  color: string;
  /** Short line over the title. Its bridge half has to be uppercase already. */
  kicker?: string;
  title: string;
  sub?: string;
  onPress: () => void;
  /** Spoken instead of the texts on the card. */
  accessibilityLabel?: string;
  accessibilityHint?: string;
  /** Shown under the texts, across the card. */
  children?: React.ReactNode;
}

/** A card on Home that leads somewhere: what it is, one line about it, and an arrow. */
export default function ActionCard({ icon, color, kicker, title, sub, onPress, accessibilityLabel, accessibilityHint, children }: Props) {
  const c = useColors();
  const s = useMemo(() => makeStyles(c), [c]);
  const tight = useTightText();
  const { fill, on } = solidPair(color);
  const tile = <MotifTile icon={icon} color={color} size={48} />;
  const arrow = (
    <View style={[s.arrow, { backgroundColor: fill }]}>
      <Ionicons name="arrow-forward" size={20} color={on} />
    </View>
  );
  const texts = (
    <View style={!tight && s.info}>
      {kicker ? <Text style={[s.kicker, { color: legibleOn(color, c.white) }]}>{kicker.toUpperCase()}</Text> : null}
      <Text style={s.title}>{title}</Text>
      {sub ? <Text style={s.sub}>{sub}</Text> : null}
    </View>
  );
  return (
    <PressableScale
      style={s.card}
      onPress={() => { haptics.selection(); onPress(); }}
      accessibilityLabel={accessibilityLabel ?? [title, sub].filter(Boolean).join('. ')}
      accessibilityHint={accessibilityHint}
    >
      {tight ? (
        <>
          <View style={s.iconsAbove}>{tile}{arrow}</View>
          {texts}
        </>
      ) : (
        <View style={s.row}>{tile}{texts}{arrow}</View>
      )}
      {children}
    </PressableScale>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  card: { backgroundColor: c.white, borderRadius: RADIUS.lg, padding: SPACING.md, marginBottom: SPACING.md, borderWidth: 1, borderColor: c.gray[100], ...SHADOWS.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  iconsAbove: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: SPACING.sm },
  info: { flex: 1 },
  kicker: { ...TYPOGRAPHY.kicker, letterSpacing: 1.2, marginBottom: 3 },
  title: { fontSize: FONT_SIZE.lg, fontWeight: '800', color: c.midnight[800], letterSpacing: -0.3 },
  sub: { fontSize: FONT_SIZE.sm, color: c.gray[500], marginTop: 2 },
  arrow: { width: 38, height: 38, borderRadius: 19, justifyContent: 'center', alignItems: 'center' },
});
