import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { DYE } from '../../theme';
import { useColors } from '../../theme/themeContext';
import { useLang } from '../../i18n/LanguageProvider';
import { streakTierName } from '../../i18n/content';
import { useChrome } from '../../hooks/useChrome';
import { badgeName } from '../../data/chrome';
import { ALL_BADGES } from '../../data/badges';
import type { ActivityResult } from '../../stores/progressStore';
import { BADGE_MOTIF } from '../../kilim/motifs';
import { palette } from '../../kilim/palettes';
import Motif from '../kilim/Motif';
import { sentence } from './Ku';
import Txt from './Txt';

export type Reward = { kind: 'level'; level: number } | { kind: 'tier'; label: string } | { kind: 'badge'; badgeId: string };

/** Everything a session earned, in the order it is worth hearing. */
export function rewardsOf(result: Pick<ActivityResult, 'leveledUp' | 'newLevel' | 'streakMilestone' | 'newBadgeIds'>): Reward[] {
  return [
    ...(result.streakMilestone ? [{ kind: 'tier' as const, label: result.streakMilestone.label }] : []),
    ...(result.leveledUp ? [{ kind: 'level' as const, level: result.newLevel }] : []),
    ...result.newBadgeIds.map((badgeId) => ({ kind: 'badge' as const, badgeId })),
  ];
}

/** Listed on the results page itself, so nobody has to dismiss three pop-ups to see their score. */
export default function Rewards({ rewards, delay = 0 }: { rewards: Reward[]; delay?: number }) {
  const c = useColors();
  const { t, lang } = useLang();
  const chrome = useChrome();
  if (rewards.length === 0) return null;

  const parts = (r: Reward) => {
    if (r.kind === 'level') {
      return {
        key: 'level', title: t.rewards.level(r.level), sub: null,
        art: (
          <View style={s.level}>
            <Svg width={58} height={52} viewBox="0 0 40 36" style={StyleSheet.absoluteFill}><Path d="M0 18L9 3H31L40 18L31 33H9Z" fill={DYE.rust} /></Svg>
            <Txt v="band" color={DYE.wool}>{r.level}</Txt>
          </View>
        ),
      };
    }
    if (r.kind === 'tier') return { key: 'tier', title: t.rewards.tier(streakTierName(r.label, t)), sub: null, art: <Motif name="flame" palette={palette(0)} width={58} /> };
    const index = ALL_BADGES.findIndex((b) => b.id === r.badgeId);
    const def = ALL_BADGES[index];
    if (!def) return null;
    const ku = badgeName(chrome, def.id);
    const name = lang === 'tr' ? def.nameTr : def.nameEn;
    return { key: def.id, title: name, sub: ku ? `${t.rewards.badge} · ${sentence(ku)}` : t.rewards.badge, art: <Motif name={BADGE_MOTIF[def.motif]} palette={palette(index)} width={58} /> };
  };

  return (
    <View>
      {rewards.map((r, i) => {
        const p = parts(r);
        return p && (
          <Animated.View key={p.key} entering={FadeInDown.delay(delay + i * 120).duration(260)} style={[s.row, { borderTopColor: c.line }]} accessible>
            {p.art}
            <View style={s.text}>
              <Txt v="strong">{p.title}</Txt>
              {p.sub && <Txt v="small" color={c.ink2}>{p.sub}</Txt>}
            </View>
          </Animated.View>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, borderTopWidth: 1, paddingVertical: 11 },
  text: { flex: 1 },
  level: { width: 58, height: 52, alignItems: 'center', justifyContent: 'center' },
});
