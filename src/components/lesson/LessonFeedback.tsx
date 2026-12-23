import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { SPACING, RADIUS, FONT_SIZE, SHADOWS, TYPOGRAPHY, ThemeColors } from '../../theme';
import { useColors } from '../../theme/ThemeProvider';
import { useChrome } from '../../hooks/useChrome';
import { useLang } from '../../i18n/LanguageProvider';
import { exerciseExplanation, resolveChoices, resolveTypedAnswer } from '../../i18n/content';
import { Lang, UiStrings } from '../../i18n/types';
import { bilingualKicker, spokenPair } from '../../data/chrome';
import type { Exercise } from '../../data/types';
import { displayAnswer } from '../../utils/answers';
import AnswerSheet from '../ui/AnswerSheet';
import Button from '../ui/Button';
import { NewrozFlame } from '../ui/KurdishDecorations';
import { pairMeaning } from './missed';
import { COMBO_SHOWN, Verdict } from './useLessonSession';

// The taught half of each praise lives in the chrome table and its meaning in
// the strings, under the same slot. A track without the slot shows the meaning.
const PRAISE = ['encourage1', 'encourage2', 'encourage3', 'encourage4', 'encourage5', 'encourage6', 'encourage7'] as const;

interface Props {
  exercise: Exercise;
  verdict: Verdict;
  bottomInset: number;
  onContinue: () => void;
}

/** The right answer as the learner should remember it. */
function answerText(exercise: Exercise, { meta }: Verdict, lang: Lang, t: UiStrings): string {
  if (meta.missedPairs) {
    return meta.missedPairs.map((pair) => pairMeaning(pair, lang)).map(({ ku, gloss }) => `${ku} = ${gloss}`).join('\n');
  }
  // The accepted spelling that is closest to what was typed.
  if (meta.note === 'digraph' && meta.spelling) return meta.spelling;
  switch (exercise.type) {
    case 'true_false':
      return exercise.correctAnswer === 'True' ? t.exercises.true : t.exercises.false;
    case 'multiple_choice':
      return displayAnswer(resolveChoices(exercise, lang).correct);
    default:
      return displayAnswer(resolveTypedAnswer(exercise, lang));
  }
}

/** The sheet after an answer: verdict, right answer, what to notice about the spelling, and the way on. */
export default function LessonFeedback({ exercise, verdict, bottomInset, onContinue }: Props) {
  const c = useColors();
  const { t, lang } = useLang();
  const chrome = useChrome();
  const styles = useMemo(() => makeStyles(c), [c]);
  const [slot] = useState(() => PRAISE[Math.floor(Math.random() * PRAISE.length)]);

  const { correct, meta, combo, endedCombo } = verdict;
  const slips = !!meta.missedPairs;
  // Neither "I don't know" nor a finished board with slips gets a red cross.
  const neutral = !correct && (slips || meta.gaveUp === true);

  const praised = correct && combo >= COMBO_SHOWN;
  const spelling = correct ? meta.spelling : undefined;
  const spellingHint = meta.note === 'spacing' ? t.lesson.spacingHint : t.lesson.spellingHint;
  const spokenNote = [
    spelling && `${t.exercises.correctSpelling}: ${spelling}. ${spellingHint}`,
    praised && `${t.lesson.comboKicker(combo)} ${spokenPair(chrome[slot], t.lesson.praise[slot])}`,
  ].filter(Boolean).join('. ');

  return (
    <AnswerSheet
      correct={correct}
      gaveUp={neutral}
      headline={slips ? t.feedback.allMatched : undefined}
      bottomInset={bottomInset}
      correctAnswer={correct ? undefined : answerText(exercise, verdict, lang, t)}
      answerLabel={slips ? t.feedback.lookAgain : undefined}
      answerNote={!correct && meta.note === 'digraph' ? t.lesson.digraphHint : undefined}
      explanation={exerciseExplanation(exercise, lang)}
      spokenNote={spokenNote}
      action={
        // No haptic of its own: what comes next brings one.
        <Button
          label={t.common.continue}
          icon="arrow-forward"
          iconPosition="right"
          color={correct ? c.success : neutral ? undefined : c.error}
          onPress={onContinue}
          haptic={false}
        />
      }
    >
      {/* The spelling comes first: with large text the praise would push it out of sight. */}
      {spelling ? (
        <View style={styles.spelling}>
          <Text style={styles.spellingLabel}>{bilingualKicker(chrome.spellingLabel, t.exercises.correctSpelling)}</Text>
          <Text style={styles.spellingText}>{spelling}</Text>
          <Text style={styles.spellingHint}>{spellingHint}</Text>
        </View>
      ) : null}
      {praised ? (
        <Animated.View entering={FadeInUp.duration(350)} style={styles.combo}>
          <NewrozFlame size={44} intensity={3} />
          <View style={styles.comboInfo}>
            <Text style={styles.comboKicker}>
              {bilingualKicker(chrome.comboKicker ? `${combo} ${chrome.comboKicker}` : '', t.lesson.comboKicker(combo))}
            </Text>
            {chrome[slot] ? <Text style={styles.praiseKu}>{chrome[slot]}</Text> : null}
            <Text style={chrome[slot] ? styles.praise : styles.praiseKu}>{t.lesson.praise[slot]}</Text>
          </View>
        </Animated.View>
      ) : null}
      {endedCombo > 0 ? (
        <View style={styles.comboEnded}>
          <Ionicons name="flame-outline" size={14} color={c.gray[500]} />
          <Text style={styles.comboEndedText}>{t.lesson.comboBroke(endedCombo)}</Text>
        </View>
      ) : null}
    </AnswerSheet>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  combo: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.md, backgroundColor: c.white, padding: SPACING.md,
    borderRadius: RADIUS.lg, borderLeftWidth: 4, borderLeftColor: c.fire[500], marginBottom: SPACING.md, ...SHADOWS.sm,
  },
  comboInfo: { flex: 1 },
  comboKicker: { ...TYPOGRAPHY.section, color: c.fireText },
  praiseKu: { fontSize: 24, fontWeight: '800', color: c.midnight[800], marginTop: 2 },
  praise: { fontSize: FONT_SIZE.sm, color: c.gray[500], marginTop: 1 },
  spelling: {
    backgroundColor: c.white, padding: SPACING.md, borderRadius: RADIUS.md, marginBottom: SPACING.sm,
    borderLeftWidth: 3, borderLeftColor: c.success,
  },
  spellingLabel: { ...TYPOGRAPHY.section, color: c.successText, marginBottom: 4 },
  spellingText: { fontSize: FONT_SIZE.lg, fontWeight: '800', color: c.midnight[800] },
  spellingHint: { fontSize: FONT_SIZE.sm, color: c.gray[600], marginTop: 6, lineHeight: 20 },
  comboEnded: {
    flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', backgroundColor: c.white,
    paddingHorizontal: SPACING.sm, paddingVertical: 4, borderRadius: RADIUS.md, borderWidth: 1, borderColor: c.gray[200],
    marginBottom: SPACING.sm,
  },
  comboEndedText: { ...TYPOGRAPHY.section, letterSpacing: 0.5, color: c.gray[500], flexShrink: 1 },
});
