import React, { useMemo } from 'react';
import { LayoutChangeEvent, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FONT_SIZE, RADIUS, SPACING, ThemeColors } from '../../theme';
import { useColors } from '../../theme/ThemeProvider';
import { solidPair } from '../../theme/contrast';
import { useLang } from '../../i18n/LanguageProvider';
import { formatPercent, streakTierName } from '../../i18n/content';
import { getTrack } from '../../data/tracks';
import { spokenPair } from '../../data/chrome';
import { useChrome } from '../../hooks/useChrome';
import { streakLevelFor, useProgressStore } from '../../stores/progressStore';
import { KurdishSun, MountainSilhouette } from '../ui/KurdishDecorations';
import KurdishAvatar from '../ui/KurdishAvatar';
import UpperText from '../ui/UpperText';
import { useLargeText } from './controls';

/** Who is learning, and the three numbers they come to look at. */
export default function ProfileHeader({ onEdit, onLayout }: { onEdit: () => void; onLayout: (e: LayoutChangeEvent) => void }) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const stacked = useLargeText();
  const { t, lang } = useLang();
  const chrome = useChrome();
  const s = useMemo(() => makeStyles(c), [c]);
  const { displayName, avatarIcon, avatarColor, totalXp, streakCount, lessonProgress, activeTrack } = useProgressStore();

  const name = displayName.trim();
  const shownName = name || chrome.learnerNoun || t.profile.nameFallback;
  const spokenName = name || spokenPair(chrome.learnerNoun, t.profile.nameFallback);
  const tier = streakTierName(streakLevelFor(streakCount).label, t);
  const completed = Object.values(lessonProgress).filter((p) => p.completed).length;
  const total = getTrack(activeTrack).content.getTotalLessons();
  // A track with no lessons authored yet reads 0%, not 0/0 as NaN%.
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
  const dot = solidPair(avatarColor);

  const stats = [
    { icon: 'flame' as const, value: String(streakCount), label: t.profile.statStreak, sub: tier, spoken: t.profile.statStreakA11y(String(streakCount), tier) },
    { icon: 'star' as const, value: String(totalXp), label: t.profile.statXp, sub: '', spoken: t.profile.statXpA11y(String(totalXp)) },
    {
      icon: 'checkmark-circle' as const,
      value: formatPercent(percent, lang),
      label: t.profile.statDone,
      sub: `${completed} / ${total}`,
      spoken: t.profile.statDoneA11y(String(percent), `${completed} / ${total}`),
    },
  ];

  return (
    <LinearGradient
      onLayout={onLayout}
      colors={c.headerGradient}
      start={{ x: 0, y: 0 }}
      end={{ x: 0.4, y: 1 }}
      style={[s.header, { paddingTop: insets.top + SPACING.lg }]}
    >
      <View style={[s.sun, { top: insets.top - 16 }]} pointerEvents="none">
        <KurdishSun size={120} color="rgba(255,255,255,0.08)" animate />
      </View>
      <View style={s.mountains} pointerEvents="none">
        <MountainSilhouette width={width} height={64} color="rgba(255,255,255,0.07)" />
      </View>

      <Pressable
        onPress={onEdit}
        style={[s.avatar, { backgroundColor: avatarColor + '33', borderColor: avatarColor }]}
        accessibilityRole="button"
        accessibilityLabel={t.profile.editProfileA11y}
      >
        <KurdishAvatar id={avatarIcon} color={c.onHeader} size={34} />
        <View style={[s.editDot, { backgroundColor: dot.fill }]}>
          <Ionicons name="pencil" size={11} color={dot.on} />
        </View>
      </Pressable>
      <Pressable style={s.nameRow} onPress={onEdit} accessibilityRole="button" accessibilityLabel={t.profile.editNameA11y(spokenName)}>
        <Text style={s.name}>{shownName}</Text>
        <Ionicons name="pencil" size={14} color={c.onHeaderMuted} />
      </Pressable>
      <UpperText style={s.subtitle}>{t.profile.subtitle}</UpperText>

      <View style={[s.stats, stacked && s.statsStacked]}>
        {stats.map((st) => (
          <View key={st.label} style={[s.stat, stacked && s.statStacked]} accessible accessibilityLabel={st.spoken}>
            <Ionicons name={st.icon} size={18} color={c.onHeader} />
            <Text style={s.statValue}>{st.value}</Text>
            <View style={stacked ? s.statTextStacked : s.statText}>
              <Text style={s.statLabel}>{st.label}</Text>
              {st.sub ? <Text style={s.statSub}>{st.sub}</Text> : null}
            </View>
          </View>
        ))}
      </View>
    </LinearGradient>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  // Top padding is applied inline from the safe-area insets (iOS notch / Android status bar).
  header: { paddingBottom: SPACING.lg, paddingHorizontal: SPACING.lg, alignItems: 'center', borderBottomLeftRadius: 24, borderBottomRightRadius: 24, overflow: 'hidden' },
  sun: { position: 'absolute', right: -16 },
  mountains: { position: 'absolute', bottom: 0, left: 0, right: 0 },
  avatar: { width: 72, height: 72, borderRadius: 36, borderWidth: 2, justifyContent: 'center', alignItems: 'center' },
  editDot: { position: 'absolute', bottom: -2, right: -2, width: 24, height: 24, borderRadius: 12, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: c.onHeader },
  nameRow: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { flexShrink: 1, fontSize: FONT_SIZE.xl, fontWeight: '700', color: c.onHeader, textAlign: 'center' },
  subtitle: { fontSize: FONT_SIZE.xs, fontWeight: '600', color: c.onHeaderMuted, letterSpacing: 1.2, textAlign: 'center' },
  stats: { flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.md, alignSelf: 'stretch' },
  statsStacked: { flexDirection: 'column' },
  // A dark veil, not a light one: small white text has to stay readable on it.
  stat: { flex: 1, backgroundColor: 'rgba(0,0,0,0.18)', borderRadius: RADIUS.md, padding: SPACING.sm, alignItems: 'center' },
  statStacked: { flex: 0, flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm, paddingHorizontal: SPACING.md },
  statValue: { fontSize: FONT_SIZE.lg, fontWeight: '800', color: c.onHeader, marginTop: 2 },
  statText: { alignItems: 'center' },
  statTextStacked: { flexDirection: 'row', flexWrap: 'wrap', columnGap: SPACING.sm, flexShrink: 1 },
  statLabel: { fontSize: FONT_SIZE.xs, fontWeight: '700', color: c.onHeader, textAlign: 'center' },
  statSub: { fontSize: FONT_SIZE.xs, color: c.onHeaderMuted, textAlign: 'center' },
});
