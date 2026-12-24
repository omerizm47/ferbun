import React from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GUTTER, MAX_WIDTH } from '../../theme';
import { useColors } from '../../theme/themeContext';
import { useLang } from '../../i18n/LanguageProvider';
import { formatPercent } from '../../i18n/content';
import { useChrome } from '../../hooks/useChrome';
import { MotifName } from '../../kilim/motifs';
import { Palette } from '../../kilim/palettes';
import type { StoryResult } from '../../stores/progressStore';
import WeaveIn from '../kilim/WeaveIn';
import Btn from '../ui/Btn';
import { sentence } from '../ui/Ku';
import Rewards, { rewardsOf } from '../ui/Rewards';
import TopBar from '../ui/TopBar';
import Txt from '../ui/Txt';

interface Props {
  passed: boolean;
  right: number;
  total: number;
  need: number;
  /** This run, in percent, to compare with the best one before it. */
  percent: number;
  result: StoryResult;
  cover: { motif: MotifName; dyes: Palette };
  next: { title: string; open: () => void } | null;
  onRetry: () => void;
  onBack: () => void;
  onExit: () => void;
}

/** One motif for each question, woven where the answer was right. */
export default function QuizResult({ passed, right, total, need, percent, result, cover, next, onRetry, onBack, onExit }: Props) {
  const c = useColors();
  const { t, lang } = useLang();
  const chrome = useChrome();
  const insets = useSafeAreaInsets();
  const width = Math.min(useWindowDimensions().width, MAX_WIDTH);
  const ku = passed ? chrome.storyDoneTitle : '';
  return (
    <View style={[s.page, { backgroundColor: c.wall }]}>
      <TopBar onExit={onExit} />
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <WeaveIn motif={cover.motif} palette={cover.dyes} cells={Array.from({ length: total }, (_, i) => (i < right ? 'woven' : 'bare'))} at={Math.max(0, right - 1)} width={width} animate={right > 0} />
        <View style={s.words}>
          {ku ? <Txt v="title" accessibilityRole="header">{sentence(ku)}</Txt> : null}
          <Txt v={ku ? 'strong' : 'lead'}>{passed ? t.reader.passed : t.reader.failed}</Txt>
          <Txt color={c.ink2} style={s.line}>{t.reader.score(right, total)}</Txt>
          {result.bestBefore !== null && result.bestBefore > percent && <Txt color={c.ink2}>{t.reader.best(formatPercent(result.bestBefore, lang))}</Txt>}
          {!passed && <Txt color={c.ink2}>{t.reader.need(need, total)}</Txt>}
          {result.xpAwarded > 0 && <Txt v="strong">{t.lesson.xp(result.xpAwarded)}</Txt>}
          <View style={s.rewards}><Rewards rewards={rewardsOf(result)} delay={passed ? 2300 : 0} /></View>
        </View>
      </ScrollView>
      <View style={[s.foot, { paddingBottom: insets.bottom + 14 }]}>
        {!passed ? <Btn label={t.reader.retry} onPress={onRetry} /> : next ? <Btn over={next.title} label={t.reader.nextStory} onPress={next.open} /> : null}
        <Btn label={t.reader.back} kind="outline" onPress={onBack} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1 },
  content: { paddingTop: 8, paddingBottom: 20, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  words: { paddingHorizontal: GUTTER, paddingTop: 22 },
  line: { marginTop: 8 },
  rewards: { marginTop: 18 },
  foot: { paddingHorizontal: GUTTER, paddingTop: 10, gap: 10, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
});
