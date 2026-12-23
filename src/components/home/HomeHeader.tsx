import React, { useMemo } from 'react';
import { View, Text, StyleSheet, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SPACING, RADIUS, FONT_SIZE, XP_PER_LEVEL, ThemeColors } from '../../theme';
import { useColors } from '../../theme/ThemeProvider';
import { useT } from '../../i18n/LanguageProvider';
import { homeGreeting } from '../../data/chrome';
import { useChrome } from '../../hooks/useChrome';
import { KurdishSun, MountainSilhouette, NewrozFlame, KilimBorder } from '../ui/KurdishDecorations';

interface Props {
  /** Local hour, 0 to 23. */
  hour: number;
  name: string;
  totalXp: number;
  level: number;
  streak: number;
  /** Space above the greeting, for the status bar. */
  topInset: number;
}

/** Greeting, level and streak on the ember gradient. */
export default function HomeHeader({ hour, name, totalXp, level, streak, topInset }: Props) {
  const c = useColors();
  const t = useT();
  const chrome = useChrome();
  const { width } = useWindowDimensions();
  const s = useMemo(() => makeStyles(c), [c]);
  const greeting = homeGreeting(chrome, hour);
  const gloss = t.home.greeting[greeting.key];
  const greetLine = name ? `${gloss}, ${name}` : gloss;
  const xpInLevel = totalXp % XP_PER_LEVEL;

  return (
    <View>
      <LinearGradient colors={c.headerGradient} style={[s.header, { paddingTop: topInset + SPACING.md }]} start={{ x: 0, y: 0 }} end={{ x: 0.4, y: 1 }}>
        <View style={[s.sunWatermark, { top: topInset - 22 }]} pointerEvents="none">
          <KurdishSun size={132} color="rgba(255,255,255,0.13)" animate={true} />
        </View>
        <View style={s.mountainDecor} pointerEvents="none">
          <MountainSilhouette width={width} height={48} color="rgba(0,0,0,0.10)" />
        </View>

        <View style={s.content}>
          <Text style={s.brandOverline}>FÊRBÛN</Text>
          <View accessible accessibilityRole="header" accessibilityLabel={[greeting.taught, greetLine].filter(Boolean).join(', ')}>
            {greeting.taught ? <Text style={s.greetKu}>{greeting.taught}</Text> : null}
            <Text style={greeting.taught ? s.greetGloss : s.greetKu}>{greetLine}</Text>
          </View>

          <View style={s.statsRow}>
            <View style={s.xpCard} accessible accessibilityLabel={`${t.home.level} ${level}, ${xpInLevel} / ${XP_PER_LEVEL} XP`}>
              <View style={s.xpTop}>
                <Text style={s.xpLevel}>{t.home.level} {level}</Text>
                <Text style={s.xpCount}>{xpInLevel} / {XP_PER_LEVEL} XP</Text>
              </View>
              <View style={s.xpBarBg}>
                <View style={[s.xpBarFill, { width: `${Math.max(3, (xpInLevel / XP_PER_LEVEL) * 100)}%` }]} />
              </View>
            </View>
            <View style={s.streakChip} accessible accessibilityLabel={t.home.streakDays(streak)}>
              <NewrozFlame size={20} intensity={streak >= 7 ? 3 : streak >= 3 ? 2 : 1} />
              <Text style={s.streakNum}>{streak}</Text>
              {chrome.streakDayNoun ? <Text style={s.streakWord}>{chrome.streakDayNoun.toUpperCase()}</Text> : null}
            </View>
          </View>
        </View>
      </LinearGradient>
      <View style={s.kilim} pointerEvents="none">
        <KilimBorder width={width} color={c.fire[200]} />
      </View>
    </View>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  header: { paddingBottom: 22, paddingHorizontal: SPACING.lg, overflow: 'hidden' },
  sunWatermark: { position: 'absolute', right: -18 },
  mountainDecor: { position: 'absolute', bottom: 0, left: 0, right: 0 },
  content: { width: '100%', maxWidth: 640, alignSelf: 'center' },
  brandOverline: { fontSize: 11, fontWeight: '700', color: c.onHeaderMuted, letterSpacing: 3, marginBottom: 6 },
  greetKu: { fontSize: 28, fontWeight: '800', color: c.onHeader, letterSpacing: -0.5 },
  greetGloss: { fontSize: FONT_SIZE.sm, color: c.onHeaderMuted, marginTop: 2, fontWeight: '500' },

  // Darker than the gradient, never lighter: a lighter panel takes the contrast
  // from the text on it.
  statsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm, alignItems: 'stretch', marginTop: SPACING.lg },
  xpCard: { flexGrow: 1, flexBasis: 200, justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.18)', borderRadius: RADIUS.lg, padding: SPACING.md, borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)' },
  xpTop: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', columnGap: SPACING.sm, marginBottom: 8 },
  xpLevel: { fontSize: FONT_SIZE.sm, fontWeight: '800', color: c.onHeader, letterSpacing: 0.3 },
  xpCount: { fontSize: FONT_SIZE.xs, fontWeight: '600', color: c.onHeaderMuted },
  xpBarBg: { height: 7, backgroundColor: 'rgba(255,255,255,0.22)', borderRadius: RADIUS.full, overflow: 'hidden' },
  xpBarFill: { height: '100%', borderRadius: RADIUS.full, backgroundColor: c.onHeader },
  streakChip: { minWidth: 78, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.18)', borderColor: 'rgba(255,255,255,0.16)', borderWidth: 1, borderRadius: RADIUS.lg, paddingVertical: SPACING.sm, paddingHorizontal: SPACING.sm, gap: 1 },
  streakNum: { fontSize: 20, fontWeight: '800', color: c.onHeader },
  streakWord: { fontSize: 11, fontWeight: '700', color: c.onHeaderMuted, letterSpacing: 1 },

  kilim: { paddingVertical: 5, backgroundColor: c.cream[50] },
});
