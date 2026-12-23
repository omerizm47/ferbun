import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SPACING, RADIUS, FONT_SIZE, SHADOWS, ThemeColors } from '../../theme';
import { useColors } from '../../theme/ThemeProvider';
import { useTightText } from '../../theme/useTightText';
import { haptics } from '../../utils/haptics';
import PressableScale from '../ui/PressableScale';

interface Props {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  sub: string;
  accessibilityLabel: string;
  /** Green for the reviews that are due, ember for everything else. */
  tone?: 'ember' | 'green';
  onPress: () => void;
}

/** A way into a practice session, at the top of the word list. */
export default function PracticeBanner({ icon, title, sub, accessibilityLabel, tone = 'ember', onPress }: Props) {
  const c = useColors();
  const s = useMemo(() => makeStyles(c), [c]);
  const tight = useTightText();
  return (
    <PressableScale
      style={[s.banner, tone === 'green' && s.green]}
      onPress={() => { haptics.selection(); onPress(); }}
      accessibilityLabel={accessibilityLabel}
    >
      {/* Next to it the title would break inside a word. */}
      {tight ? null : (
        <View style={s.iconWrap}>
          <Ionicons name={icon} size={20} color={c.onAccent} />
        </View>
      )}
      <View style={s.info}>
        <Text style={s.title}>{title}</Text>
        <Text style={s.sub}>{sub}</Text>
      </View>
      <Ionicons name="arrow-forward" size={18} color={c.onAccent} />
    </PressableScale>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  banner: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, backgroundColor: c.fireSolid, borderRadius: RADIUS.lg, padding: SPACING.md, marginBottom: 12, ...SHADOWS.md },
  green: { backgroundColor: c.success },
  iconWrap: { width: 40, height: 40, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.18)', justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  info: { flex: 1 },
  title: { fontSize: FONT_SIZE.md, fontWeight: '800', color: c.onAccent, letterSpacing: -0.2 },
  sub: { fontSize: FONT_SIZE.xs, color: c.onAccent, marginTop: 1 },
});
