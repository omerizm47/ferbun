import React from 'react';
import { StyleSheet, View } from 'react-native';
import { SPACING } from '../../theme';
import { useColors } from '../../theme/ThemeProvider';
import { useT } from '../../i18n/LanguageProvider';
import Button from '../ui/Button';

interface Props {
  onCheck: () => void;
  onDontKnow: () => void;
  checkDisabled?: boolean;
}

/**
 * The two ways out of a question the learner has to produce an answer for:
 * check what they made, or admit they don't know and be shown it. Without the
 * second one a learner who is stuck can only type nonsense or leave the lesson.
 */
export default function AnswerActions({ onCheck, onDontKnow, checkDisabled = false }: Props) {
  const c = useColors();
  const t = useT();
  return (
    <View style={styles.wrap}>
      {/* Checking vibrates with its verdict, so the button itself stays still. */}
      <Button label={t.common.check} onPress={onCheck} haptic={false} disabled={checkDisabled} />
      <Button label={t.exercises.dontKnow} onPress={onDontKnow} variant="ghost" color={c.gray[500]} style={styles.dontKnow} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: SPACING.md, gap: SPACING.xs },
  dontKnow: { paddingVertical: 12 },
});
