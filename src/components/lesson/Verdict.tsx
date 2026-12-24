import React from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GUTTER, MAX_WIDTH } from '../../theme';
import { useColors } from '../../theme/themeContext';
import { useT } from '../../i18n/LanguageProvider';
import { useAnnounce } from '../../hooks/useAnnounce';
import { useChrome } from '../../hooks/useChrome';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import Btn from '../ui/Btn';
import { sentence } from '../ui/Ku';
import Txt from '../ui/Txt';

/** plain: neither right nor wrong. The learner asked for the answer, or finished a board with a few slips. */
export type Tone = 'right' | 'wrong' | 'plain';

interface Props {
  tone: Tone;
  /** What a plain one says; the other two have their own word. */
  headline?: string;
  /** Stands in for the usual word of praise after a run of right answers. */
  praise?: { ku: string; gloss: string };
  note?: string;
  /** What should have been answered, or how it is spelled, and what to notice about it. */
  answer?: { label?: string; text: string; hint?: string };
  explanation?: string;
  onNext: () => void;
  nextLabel?: string;
}

/** After every answer: whether it was right, the taught word for that, and one way on. */
export default function Verdict({ tone, headline, praise, note, answer, explanation, onNext, nextLabel }: Props) {
  const c = useColors();
  const t = useT();
  const chrome = useChrome();
  const insets = useSafeAreaInsets();
  const still = useReducedMotion();
  const { height } = useWindowDimensions();
  const { ground, ink, plain, ku } = {
    right: { ground: c.rightWash, ink: c.rightInk, plain: t.feedback.correct, ku: praise?.ku || chrome.feedbackCorrect },
    wrong: { ground: c.wrongWash, ink: c.wrongInk, plain: t.feedback.wrong, ku: chrome.feedbackWrong },
    plain: { ground: c.raised, ink: c.ink, plain: headline ?? '', ku: '' },
  }[tone];
  const gloss = [ku ? praise?.gloss ?? plain : null, note].filter(Boolean).join('. ');

  // The panel appears far from the focused answer, so say it out loud as well.
  useAnnounce([plain, answer && [answer.label, answer.text].filter(Boolean).join(': '), answer?.hint, explanation].filter(Boolean).join('. '));

  return (
    <Animated.View
      entering={still ? undefined : FadeInDown.duration(220)}
      style={[s.panel, { backgroundColor: ground, borderTopColor: tone === 'plain' ? c.line : ground, paddingBottom: insets.bottom + 14 }]}
    >
      <ScrollView style={{ maxHeight: height * 0.4 }} contentContainerStyle={s.words} showsVerticalScrollIndicator={false} bounces={false}>
        <View style={s.head}>
          <Txt v="heading" color={ink}>{ku ? sentence(ku) : plain}</Txt>
          {gloss ? <Txt v="small" color={ink}>{gloss}</Txt> : null}
        </View>
        {answer && (
          <View>
            {answer.label ? <Txt v="small" color={ink}>{answer.label}</Txt> : null}
            <Txt v="lead" selectable>{answer.text}</Txt>
          </View>
        )}
        {answer?.hint ? <Txt>{answer.hint}</Txt> : null}
        {explanation ? <Txt>{explanation}</Txt> : null}
      </ScrollView>
      <View style={s.wide}><Btn label={nextLabel ?? t.common.continue} onPress={onNext} /></View>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  panel: { paddingHorizontal: GUTTER, paddingTop: 18, gap: 16, borderTopWidth: 1.5 },
  wide: { width: '100%', maxWidth: MAX_WIDTH - GUTTER * 2, alignSelf: 'center' },
  words: { gap: 10, width: '100%', maxWidth: MAX_WIDTH - GUTTER * 2, alignSelf: 'center' },
  head: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 12 },
});
