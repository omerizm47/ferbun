import React, { useMemo, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { FONT_SIZE, RADIUS, SPACING, ThemeColors } from '../../theme';
import { useColors } from '../../theme/ThemeProvider';
import { useT } from '../../i18n/LanguageProvider';
import { buildSnapshot, earnedBadgeSet, useProgressStore } from '../../stores/progressStore';
import { BadgeProgress, getBadgeProgress } from '../../utils/badges';
import { haptics } from '../../utils/haptics';
import BadgeCard from '../ui/BadgeCard';
import PressableScale from '../ui/PressableScale';
import { Section } from './controls';

const FEATURED = 3;

/** The badges worth a first look: the one won last, then those closest to being won. */
export function featuredBadges(all: BadgeProgress[], earnedBadgeIds: string[]): BadgeProgress[] {
  const latest = earnedBadgeIds[earnedBadgeIds.length - 1];
  const rank = (b: BadgeProgress) => {
    if (b.def.id === latest) return 2;
    return b.earned || b.target === 0 ? -1 : b.current / b.target;
  };
  // Sorting is stable, so badges that are equally far away stay in catalogue order.
  return [...all].sort((a, b) => rank(b) - rank(a)).slice(0, FEATURED);
}

export default function BadgesSection() {
  const c = useColors();
  const t = useT();
  const s = useMemo(() => makeStyles(c), [c]);
  const [showAll, setShowAll] = useState(false);
  const { lessonProgress, vocabMastery, completedStories, streakCount, maxComboEver, activeTrack, inactiveTracks, earnedBadgeIds } = useProgressStore();

  // Badges once earned stay earned, even if e.g. the streak later breaks.
  const badges = useMemo(() => {
    const source = { lessonProgress, vocabMastery, completedStories, streakCount, maxComboEver, activeTrack, inactiveTracks, earnedBadgeIds };
    return getBadgeProgress(buildSnapshot(source), earnedBadgeSet(source));
  }, [lessonProgress, vocabMastery, completedStories, streakCount, maxComboEver, activeTrack, inactiveTracks, earnedBadgeIds]);
  const shown = showAll ? badges : featuredBadges(badges, earnedBadgeIds);
  const label = showAll ? t.badges.showFewer : t.badges.showAll(badges.length);

  return (
    <Section title={t.badges.title}>
      <Text style={s.count}>{t.badges.progress(badges.filter((b) => b.earned).length, badges.length)}</Text>
      {shown.map((b, i) => (
        <BadgeCard key={b.def.id} def={b.def} earned={b.earned} progress={b} index={i} />
      ))}
      <PressableScale
        style={s.more}
        onPress={() => {
          haptics.selection();
          setShowAll(!showAll);
        }}
        accessibilityLabel={label}
        accessibilityState={{ expanded: showAll }}
      >
        <Text style={s.moreText}>{label}</Text>
      </PressableScale>
    </Section>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  count: { fontSize: FONT_SIZE.sm, color: c.gray[500], marginBottom: SPACING.sm },
  more: { minHeight: 48, alignItems: 'center', justifyContent: 'center', paddingHorizontal: SPACING.md, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: c.gray[200], backgroundColor: c.white },
  moreText: { fontSize: FONT_SIZE.sm, fontWeight: '700', color: c.fireText, textAlign: 'center' },
});
