import React from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DYE, GUTTER, MAX_WIDTH } from '../../theme';
import { useColors } from '../../theme/themeContext';
import { useLang } from '../../i18n/LanguageProvider';
import { unitTitle } from '../../i18n/content';
import { useChrome } from '../../hooks/useChrome';
import type { LessonResult } from '../../stores/progressStore';
import type { LoomUnit } from '../../kilim/loom';
import { unitMotif } from '../../kilim/motifs';
import { onDye, palette } from '../../kilim/palettes';
import WeaveIn from '../kilim/WeaveIn';
import Btn from '../ui/Btn';
import { sentence } from '../ui/Ku';
import Rewards, { rewardsOf } from '../ui/Rewards';
import SystemBar from '../ui/SystemBar';
import Txt from '../ui/Txt';
import type { Meaning } from './missed';
import { Ending, RETRY_BELOW } from './path';

interface Props {
  unit: LoomUnit;
  /** Which of the unit's lessons was just finished. */
  at: number;
  /** Weave it row by row: a first finish, or the first perfect one. */
  fresh: boolean;
  score: number;
  right: number;
  total: number;
  result: LessonResult;
  missed: Meaning[];
  /** What this run brought to its end, besides the lesson. */
  ending: Ending | null;
  next: { title: string; start: () => void } | null;
  onRetry: () => void;
  onDone: () => void;
}

const SHOWN = 5;

/** The lesson becomes cloth, then the score, then the next one. All on one page. */
export default function LessonFinish({ unit, at, fresh, score, right, total, result, missed, ending, next, onRetry, onDone }: Props) {
  const c = useColors();
  const { t, lang } = useLang();
  const chrome = useChrome();
  const insets = useSafeAreaInsets();
  const width = Math.min(useWindowDimensions().width, MAX_WIDTH);
  const dyes = palette(unit.look);
  const ink = onDye(dyes.field);
  // More missed than known: the best next step is this lesson, and it is no moment for congratulations.
  const again = score < RETRY_BELOW;
  const praise = again ? '' : chrome.congratsTitle;
  const done = ending === 'courseDone' ? t.lesson.courseComplete : ending === 'unit' ? t.lesson.unitComplete : t.lesson.complete;
  const xp = result.xpAwarded;

  return (
    <View style={[s.page, { backgroundColor: c.wall }]}>
      <SystemBar over={ink === DYE.wool ? 'dark' : 'light'} />
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <View style={[s.band, { backgroundColor: DYE[dyes.field], paddingTop: insets.top + 10 }]}>
          <View style={[s.stripe, { width }]}>
            <Txt v="band" color={ink}>{sentence(unit.unit.titleKu)}</Txt>
            <Txt v="small" color={ink}>{unitTitle(unit.unit, lang)}</Txt>
          </View>
        </View>
        <View style={{ width, alignSelf: 'center' }}>
          <WeaveIn motif={unitMotif(unit.look)} palette={dyes} cells={unit.lessons.map((l) => l.state)} at={at} width={width} animate={fresh} />
        </View>

        <View style={s.words}>
          <Txt v="title" accessibilityRole="header">{praise ? sentence(praise) : done}</Txt>
          {praise ? <Txt v="strong">{done}</Txt> : null}
          {ending && <Txt style={s.line}>{ending === 'unit' ? t.lesson.unitCompleteSub(unitTitle(unit.unit, lang)) : t.lesson.courseCompleteSub}</Txt>}
          <Txt color={c.ink2} style={s.line}>{score >= 100 ? t.lesson.perfect : t.lesson.firstTry(right, total)}</Txt>
          {xp > 0 ? <Txt v="strong">{t.lesson.xp(xp)}</Txt> : <Txt color={c.ink2}>{result.xpLeft > 0 ? t.lesson.replayHint : t.lesson.allEarned}</Txt>}

          <View style={s.rewards}><Rewards rewards={rewardsOf(result)} delay={fresh ? 2300 : 0} /></View>

          {missed.length > 0 && (
            <Animated.View entering={FadeIn.delay(200)} style={s.missed}>
              <Txt v="strong">{t.lesson.missedTitle}</Txt>
              {missed.slice(0, SHOWN).map((m) => (
                <View key={`${m.ku}\n${m.gloss}`} style={[s.miss, { borderTopColor: c.line }]} accessible>
                  <Txt v="strong" style={s.half}>{m.ku}</Txt>
                  <Txt color={c.ink2} style={s.half}>{m.gloss}</Txt>
                </View>
              ))}
              {missed.length > SHOWN && <Txt v="small" color={c.ink2}>{t.lesson.more(missed.length - SHOWN)}</Txt>}
            </Animated.View>
          )}
        </View>
      </ScrollView>

      <View style={[s.foot, { paddingBottom: insets.bottom + 14 }]}>
        {again ? <Btn label={t.common.retry} onPress={onRetry} /> : next ? <Btn over={next.title} label={t.lesson.nextLesson} onPress={next.start} /> : null}
        <Btn label={t.common.done} kind={again || next ? 'outline' : 'action'} onPress={onDone} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1 },
  scroll: { paddingBottom: 20 },
  band: { alignItems: 'center' },
  stripe: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', columnGap: 12, paddingHorizontal: 16, paddingBottom: 6 },
  words: { paddingHorizontal: GUTTER, paddingTop: 24, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  line: { marginTop: 8 },
  rewards: { marginTop: 22 },
  missed: { gap: 8, marginTop: 8 },
  miss: { flexDirection: 'row', gap: 12, borderTopWidth: 1, paddingTop: 10, paddingBottom: 4 },
  half: { flex: 1 },
  foot: { paddingHorizontal: GUTTER, paddingTop: 10, gap: 10, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
});
