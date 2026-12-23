import React, { useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SPACING, RADIUS, FONT_SIZE, SHADOWS, ThemeColors } from '../../theme';
import { useColors } from '../../theme/ThemeProvider';
import { Exercise } from '../../data/types';
import { haptics } from '../../utils/haptics';
import { announce } from '../../hooks/useAnnounce';
import { useChrome } from '../../hooks/useChrome';
import { bilingualKicker } from '../../data/chrome';
import { useLang } from '../../i18n/LanguageProvider';
import { exercisePrompt } from '../../i18n/content';
import { AnswerHandler } from './answerTypes';
import { isAcceptedOrder, layOutTiles, WordTile } from './wordOrder';
import AnswerActions from './AnswerActions';
import QuestionPrompt from './QuestionPrompt';
import QuestionScroll from './QuestionScroll';

interface Props {
  exercise: Exercise;
  onAnswer: AnswerHandler;
  disabled: boolean;
}

/**
 * Build a Kurdish sentence from word tiles: tap one and it joins the end of the
 * sentence, tap it there and it goes back. The meaning stands above. A used
 * tile keeps its place in the bank as an empty slot, so the others never move
 * under the finger and a screen reader keeps its position.
 */
export default function WordOrderExercise({ exercise, onAnswer, disabled }: Props) {
  const c = useColors();
  const { t, lang } = useLang();
  const chrome = useChrome();
  const styles = useMemo(() => makeStyles(c), [c]);

  // eslint-disable-next-line react-hooks/exhaustive-deps -- laid out once per exercise
  const tiles = useMemo(() => layOutTiles(exercise), [exercise.id]);
  const [placed, setPlaced] = useState<WordTile[]>([]);
  const [verdict, setVerdict] = useState<'correct' | 'wrong' | null>(null);
  // Refs beside the state: two quick taps can both arrive before the next render.
  const placedRef = useRef<WordTile[]>([]);
  const answered = useRef(false);

  const toggle = (tile: WordTile) => {
    if (disabled || answered.current) return;
    haptics.light();
    const now = placedRef.current;
    const next = now.includes(tile) ? now.filter((p) => p !== tile) : [...now, tile];
    placedRef.current = next;
    setPlaced(next);
    announce(t.exercises.orderSentenceA11y(next.map((p) => p.text).join(' ')));
  };

  const handleCheck = () => {
    if (disabled || answered.current || placedRef.current.length === 0) return;
    answered.current = true;
    const correct = isAcceptedOrder(exercise, placedRef.current.map((p) => p.text));
    setVerdict(correct ? 'correct' : 'wrong');
    if (correct) haptics.success(); else haptics.error();
    onAnswer(correct);
  };

  const handleDontKnow = () => {
    if (disabled || answered.current) return;
    answered.current = true;
    onAnswer(false, { gaveUp: true });
  };

  return (
    <QuestionScroll>
      <QuestionPrompt kicker={bilingualKicker(chrome.exOrderKicker, t.exercises.orderKicker)} questionEn={exercisePrompt(exercise, lang)} />

      <View style={[styles.tray, verdict === 'correct' && styles.trayCorrect, verdict === 'wrong' && styles.trayWrong]}>
        {placed.length === 0 ? <Text style={styles.placeholder}>{t.exercises.orderPlaceholder}</Text> : null}
        {placed.map((tile, i) => (
          <TouchableOpacity
            key={tile.id}
            style={[styles.tile, styles.tilePlaced]}
            onPress={() => toggle(tile)}
            activeOpacity={0.8}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel={t.exercises.orderPlacedA11y(tile.text, i + 1)}
            accessibilityHint={disabled ? undefined : t.exercises.orderRemoveHint}
          >
            <Text style={[styles.tileText, styles.tileTextPlaced]}>{tile.text}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.bank}>
        {tiles.map((tile) => {
          const used = placed.includes(tile);
          return (
            <TouchableOpacity
              key={tile.id}
              style={[styles.tile, used && styles.tileUsed]}
              onPress={() => toggle(tile)}
              activeOpacity={0.8}
              disabled={disabled || used}
              accessibilityRole="button"
              accessibilityLabel={used ? t.exercises.orderUsedA11y(tile.text) : tile.text}
              accessibilityHint={disabled || used ? undefined : t.exercises.orderAddHint}
              accessibilityState={{ disabled: disabled || used }}
            >
              <Text style={[styles.tileText, used && styles.tileTextUsed]}>{tile.text}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {!disabled && <AnswerActions onCheck={handleCheck} onDontKnow={handleDontKnow} checkDisabled={placed.length === 0} />}
    </QuestionScroll>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  // Two rows of tiles high from the start, so the bank does not jump at the second row.
  tray: {
    flexDirection: 'row', flexWrap: 'wrap', alignContent: 'flex-start', gap: SPACING.sm,
    minHeight: 48 * 2 + SPACING.sm * 3, padding: SPACING.sm, borderRadius: RADIUS.lg,
    borderWidth: 1.5, borderColor: c.gray[200], backgroundColor: c.gray[50],
  },
  trayCorrect: { borderColor: c.success, backgroundColor: c.successBg },
  trayWrong: { borderColor: c.error, backgroundColor: c.errorBg },
  placeholder: { fontSize: FONT_SIZE.sm, color: c.gray[400], padding: SPACING.sm },
  bank: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: SPACING.sm, marginTop: SPACING.lg, marginBottom: SPACING.sm },
  tile: {
    minHeight: 48, minWidth: 48, maxWidth: '100%', justifyContent: 'center', alignItems: 'center',
    paddingVertical: SPACING.sm, paddingHorizontal: SPACING.md, borderRadius: RADIUS.md,
    borderWidth: 1.5, borderColor: c.gray[200], backgroundColor: c.white, ...SHADOWS.sm,
  },
  tilePlaced: { borderColor: c.fire[400], backgroundColor: c.fireSoft },
  tileUsed: { backgroundColor: c.gray[100], shadowOpacity: 0, elevation: 0 },
  tileText: { fontSize: FONT_SIZE.lg, fontWeight: '700', color: c.midnight[800], textAlign: 'center' },
  tileTextPlaced: { color: c.fireText },
  tileTextUsed: { opacity: 0 },
});
