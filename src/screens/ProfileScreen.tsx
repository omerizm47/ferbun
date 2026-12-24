import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GUTTER, MAX_WIDTH, STREAK_LEVELS, XP_PER_LEVEL } from '../theme';
import { useTheme } from '../theme/themeContext';
import { useT } from '../i18n/LanguageProvider';
import { streakTierName } from '../i18n/content';
import { ALL_BADGES } from '../data/badges';
import { useChrome } from '../hooks/useChrome';
import { useNow } from '../hooks/useNow';
import { useTrackContent } from '../hooks/useTrackContent';
import { readLoom, signatureOf } from '../kilim/loom';
import { AVATAR_MOTIF } from '../kilim/motifs';
import { signDye, signPalette } from '../kilim/palettes';
import { RootStackParamList } from '../navigation/AppNavigator';
import { buildSnapshot, earnedBadgeSet, useProgressStore } from '../stores/progressStore';
import { getBadgeProgress } from '../utils/badges';
import HangingKilim from '../components/kilim/HangingKilim';
import Motif from '../components/kilim/Motif';
import Badges from '../components/profile/Badges';
import EditMark from '../components/profile/EditMark';
import FocusAwareStatusBar from '../components/ui/FocusAwareStatusBar';
import Icon from '../components/ui/Icon';
import { sentence } from '../components/ui/Ku';
import Press from '../components/ui/Press';
import Txt from '../components/ui/Txt';

const TIERS = Object.values(STREAK_LEVELS);

export default function ProfileScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const { colors: c } = useTheme();
  const t = useT();
  const chrome = useChrome();
  const { courses, stories, getTotalLessons } = useTrackContent();
  const progress = useProgressStore();
  const { displayName, avatarIcon, avatarColor, totalXp, currentLevel, streakCount, bestStreak, lessonProgress, vocabMastery, completedStories, getStreakLevel } = progress;
  const [editing, setEditing] = useState(false);
  const now = useNow();

  const loom = useMemo(() => readLoom(courses, lessonProgress), [courses, lessonProgress]);
  // Badges once earned stay earned, even if e.g. the streak later breaks.
  const earned = earnedBadgeSet(progress);
  const name = displayName.trim() || sentence(chrome.learnerNoun) || t.profile.nameFallback;
  const lessonsDone = loom.reduce((n, u) => n + u.done, 0);
  const storiesDone = stories.filter((x) => completedStories[x.id]).length;
  const tier = TIERS.findIndex((x) => x.label === getStreakLevel().label);
  const nextTier = TIERS[tier + 1];

  const width = Math.min(useWindowDimensions().width, MAX_WIDTH) - GUTTER * 2;
  // The rug here is half the page wide, so a long name is signed with its first part.
  const signedAs = name.length > 12 ? displayName.trim().split(/\s+/)[0] : displayName;
  const ledger = [
    { value: t.profile.ofTotal(lessonsDone, getTotalLessons()), label: t.profile.lessons },
    { value: String(Object.keys(vocabMastery).length), label: t.profile.words },
    { value: t.profile.ofTotal(storiesDone, stories.length), label: t.profile.stories },
    { value: String(streakCount), label: t.profile.streak, note: bestStreak > streakCount ? t.profile.bestStreak(bestStreak) : nextTier ? t.profile.tierLeft(nextTier.min - streakCount, streakTierName(nextTier.label, t)) : t.profile.tierTop },
  ];

  return (
    <View style={[s.fill, { backgroundColor: c.wall, paddingTop: insets.top }]}>
      <FocusAwareStatusBar />
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <View style={s.head}>
          <Press onPress={() => setEditing(true)} style={s.who} accessibilityLabel={t.profile.editA11y(name)}>
            <Motif name={AVATAR_MOTIF[avatarIcon] ?? 'sun'} palette={signPalette(signDye(avatarColor))} width={78} />
            <View style={s.fill}>
              <View style={s.name}>
                <Txt v={name.length > 12 ? 'band' : 'heading'} numberOfLines={2} style={[s.shrink, name.length > 18 && s.longName]}>{name}</Txt>
                <View style={s.pencil}><Icon name="pencil" color={c.ink2} size={18} weight={2} /></View>
              </View>
              <Txt v="small" color={c.ink2}>{t.profile.level(currentLevel)}</Txt>
              <Txt v="small" color={c.ink2}>{t.profile.toNext(XP_PER_LEVEL - (totalXp % XP_PER_LEVEL), currentLevel + 1)}</Txt>
            </View>
          </Press>
          <Press onPress={() => navigation.navigate('Settings')} style={s.gear} accessibilityLabel={t.profile.settings}><Icon name="settings" color={c.ink} /></Press>
        </View>

        <View style={s.columns}>
          <HangingKilim loom={loom} width={Math.round(Math.min(width * 0.5, 240))} signature={signatureOf(signedAs, lessonProgress, now)} label={t.profile.kilimA11y(lessonsDone, getTotalLessons())} />
          <View style={s.fill}>
            {ledger.map((row) => (
              <View key={row.label} style={s.entry} accessible accessibilityLabel={[`${row.label}: ${row.value}`, row.note].filter(Boolean).join('. ')}>
                <Txt v="heading">{row.value}</Txt>
                <Txt v="small" color={c.ink2}>{row.label}</Txt>
                {row.note ? <Txt v="small" color={c.ink2}>{row.note}</Txt> : null}
              </View>
            ))}
          </View>
        </View>

        <View style={s.badgesHead}>
          <Txt v="lead" accessibilityRole="header">{t.profile.badgesTitle}</Txt>
          <Txt color={c.ink2}>{t.profile.badgesOf(earned.size, ALL_BADGES.length)}</Txt>
        </View>
        <Badges badges={getBadgeProgress(buildSnapshot(progress), earned)} />
      </ScrollView>
      {editing && <EditMark onClose={() => setEditing(false)} />}
    </View>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  content: { paddingHorizontal: GUTTER, paddingTop: 12, paddingBottom: 36, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  head: { flexDirection: 'row', alignItems: 'center', marginBottom: 24 },
  who: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14 },
  name: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  shrink: { flexShrink: 1 },
  longName: { fontSize: 18, lineHeight: 24 },
  pencil: { width: 18 },
  gear: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', marginRight: -10 },
  columns: { flexDirection: 'row', gap: 20 },
  entry: { marginBottom: 22 },
  badgesHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 32, marginBottom: 16 },
});
