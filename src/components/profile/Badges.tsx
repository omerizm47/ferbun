import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useColors } from '../../theme/themeContext';
import { useLang } from '../../i18n/LanguageProvider';
import { badgeName } from '../../data/chrome';
import { useChrome } from '../../hooks/useChrome';
import { BADGE_MOTIF } from '../../kilim/motifs';
import { palette } from '../../kilim/palettes';
import type { BadgeProgress } from '../../utils/badges';
import Motif from '../kilim/Motif';
import Btn from '../ui/Btn';
import { sentence } from '../ui/Ku';
import Press from '../ui/Press';
import Row from '../ui/Row';
import Sheet from '../ui/Sheet';
import Txt from '../ui/Txt';

/** The longest word in a badge name still fits a third of the smallest phone. */
const NAME_GROWTH = 1.12;

/** Roughly the order they come in, so the one named next is always within reach. */
const WITHIN_REACH = ['first_lesson', 'perfect_lesson', 'first_story', 'streak_3', 'ten_lessons', 'vocab_10_mastered', 'streak_7', 'combo_master', 'vocab_50_mastered', 'streak_30', 'all_stories', 'all_lessons'];

/** What has been earned, and the one thing to go for next. */
export default function Badges({ badges: progress }: { badges: BadgeProgress[] }) {
  const c = useColors();
  const { t, lang } = useLang();
  const chrome = useChrome();
  const [open, setOpen] = useState<number | null>(null);

  const badges = progress.map(({ def, earned: has, current, target }, i) => {
    const ku = badgeName(chrome, def.id);
    return {
      id: def.id,
      has,
      state: has ? t.profile.earned : t.profile.notEarned,
      ku: ku ? sentence(ku) : '',
      name: lang === 'tr' ? def.nameTr : def.nameEn,
      how: lang === 'tr' ? def.descTr : def.descEn,
      // Said only where there is something to count: "0 of 1" tells nobody anything.
      far: !has && target > 1 ? t.profile.badgesOf(current, target) : '',
      medallion: (width: number) => <Motif name={BADGE_MOTIF[def.motif]} palette={palette(i)} width={width} mode={has ? 'woven' : 'bare'} />,
    };
  });
  const shown = open === null ? null : badges[open];
  const next = badges.filter((b) => !b.has).sort((a, b) => WITHIN_REACH.indexOf(a.id) - WITHIN_REACH.indexOf(b.id))[0];

  return (
    <View>
      <View style={s.grid}>
        {badges.map((b, i) => b.has && (
          <Press key={b.id} onPress={() => setOpen(i)} style={s.badge} accessibilityLabel={`${b.name}. ${b.state}. ${b.how}`}>
            {b.medallion(76)}
            <Txt v="small" center maxFontSizeMultiplier={NAME_GROWTH} style={s.name}>{b.name}</Txt>
          </Press>
        ))}
      </View>
      {next && <Row art={next.medallion(46)} title={`${t.profile.nextBadge}: ${next.name}`} sub={next.how} end={next.far ? <Txt v="smallStrong">{next.far}</Txt> : null} onPress={() => setOpen(badges.indexOf(next))} accessibilityLabel={[`${t.profile.nextBadge}: ${next.name}`, next.how, next.far].filter(Boolean).join('. ')} />}
      {shown && (
        <Sheet open onClose={() => setOpen(null)} footer={<Btn label={t.common.close} kind="outline" onPress={() => setOpen(null)} />}>
          <View style={s.detail}>
            {shown.medallion(148)}
            {shown.ku ? <Txt v="heading" center style={s.title} accessibilityRole="header">{shown.ku}</Txt> : null}
            <Txt v="strong" center style={!shown.ku && s.title}>{shown.name}</Txt>
            <Txt color={c.ink2} center style={s.how}>{shown.how}</Txt>
            <Txt v="smallStrong" center>{shown.state}</Txt>
          </View>
        </Sheet>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 16, marginBottom: 16 },
  badge: { width: '33.333%', alignItems: 'center' },
  name: { marginTop: 6, paddingHorizontal: 1 },
  detail: { alignItems: 'center' },
  title: { marginTop: 16 },
  how: { marginTop: 6, marginBottom: 8 },
});
