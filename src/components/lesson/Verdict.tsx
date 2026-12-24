import React, { useEffect } from 'react';
import { AccessibilityInfo, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GUTTER } from '../../theme';
import { useColors } from '../../theme/themeContext';
import { useT } from '../../i18n/LanguageProvider';
import { useChrome } from '../../hooks/useChrome';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import Btn from '../ui/Btn';
import { sentence } from '../ui/Ku';
import Txt from '../ui/Txt';

interface Props {
  correct: boolean;
  /** Stands in for the usual word of praise after a run of right answers. */
  praise?: { ku: string; gloss: string };
  note?: string;
  /** What should have been answered, or how it is spelled. */
  answer?: { label: string; text: string };
  explanation?: string;
  onNext: () => void;
  nextLabel?: string;
}

/** After every answer: whether it was right, the taught word for that, and one way on. */
export default function Verdict({ correct, praise, note, answer, explanation, onNext, nextLabel }: Props) {
  const c = useColors();
  const t = useT();
  const chrome = useChrome();
  const insets = useSafeAreaInsets();
  const still = useReducedMotion();
  const { height } = useWindowDimensions();
  const plain = correct ? t.feedback.correct : t.feedback.wrong;
  const ku = praise?.ku || (correct ? chrome.feedbackCorrect : chrome.feedbackWrong);
  const ink = correct ? c.rightInk : c.wrongInk;
  const gloss = [ku ? praise?.gloss ?? plain : null, note].filter(Boolean).join('. ');

  // The panel appears far from the focused answer, so say it out loud as well.
  const spoken = [plain, answer && `${answer.label}: ${answer.text}`].filter(Boolean).join('. ');
  useEffect(() => { AccessibilityInfo.announceForAccessibility(spoken); }, [spoken]);

  return (
    <Animated.View
      entering={still ? undefined : FadeInDown.duration(220)}
      style={[s.panel, { backgroundColor: correct ? c.rightWash : c.wrongWash, paddingBottom: insets.bottom + 14 }]}
    >
      <ScrollView style={{ maxHeight: height * 0.4 }} contentContainerStyle={s.words} showsVerticalScrollIndicator={false} bounces={false}>
        <View style={s.head}>
          <Txt v="heading" color={ink}>{ku ? sentence(ku) : plain}</Txt>
          {gloss ? <Txt v="small" color={ink}>{gloss}</Txt> : null}
        </View>
        {answer && (
          <View>
            <Txt v="small" color={ink}>{answer.label}</Txt>
            <Txt v="lead" selectable>{answer.text}</Txt>
          </View>
        )}
        {explanation ? <Txt>{explanation}</Txt> : null}
      </ScrollView>
      <Btn label={nextLabel ?? t.common.continue} onPress={onNext} />
    </Animated.View>
  );
}

const s = StyleSheet.create({
  panel: { paddingHorizontal: GUTTER, paddingTop: 18, gap: 16 },
  words: { gap: 10 },
  head: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 12 },
});
