import React, { useState, useMemo, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SPACING, RADIUS, FONT_SIZE, SHADOWS, ThemeColors } from '../../theme';
import { useColors } from '../../theme/ThemeProvider';
import { Exercise } from '../../data/types';
import { AnswerHandler } from './answerTypes';
import { shuffle } from '../../utils/shuffle';
import { announce } from '../../hooks/useAnnounce';
import { haptics } from '../../utils/haptics';
import { useLang } from '../../i18n/LanguageProvider';
import { exercisePrompt } from '../../i18n/content';
import { useChrome } from '../../hooks/useChrome';
import { bilingualKicker } from '../../data/chrome';
import { fitWords } from '../flashcards/textFit';
import QuestionPrompt from './QuestionPrompt';
import QuestionScroll from './QuestionScroll';

interface Props { exercise: Exercise; onAnswer: AnswerHandler; disabled: boolean; }

type Item = { id: string; pairId: number; text: string };
type TileState = 'idle' | 'selected' | 'matched' | 'wrong';

const TILE_BORDER = 1.5;

/**
 * Tap-to-match mini-game: tap a Kurdish word, then its meaning, or the other
 * way round. Correct pairs lock in green; a mismatch flashes red and resets.
 * The learner always gets to the end of the board. It counts as right only when
 * no pair was mismatched on the way; otherwise the verdict is false and
 * `missedPairs` names the words that were asked about and mismatched.
 */
export default function MatchPairsExercise({ exercise, onAnswer, disabled }: Props) {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  const { t, lang } = useLang();
  const chrome = useChrome();
  const { width, fontScale } = useWindowDimensions();

  // eslint-disable-next-line react-hooks/exhaustive-deps -- pairs are fixed per exercise
  const pairs = useMemo(() => exercise.pairs ?? [], [exercise.id]);
  const gloss = (p: { en: string; tr?: string }) => (lang === 'tr' && p.tr ? p.tr : p.en);

  // Each column shuffled independently so the answers never line up by row.
  // Re-shuffle only when the exercise or bridge language changes.
  const leftItems = useMemo<Item[]>(
    () => shuffle(pairs.map((p, i) => ({ id: `L${i}`, pairId: i, text: p.ku }))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [exercise.id, lang],
  );
  const rightItems = useMemo<Item[]>(
    () => shuffle(pairs.map((p, i) => ({ id: `R${i}`, pairId: i, text: gloss(p) }))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [exercise.id, lang],
  );

  // One size for the whole board: the largest at which its longest word stays in one piece.
  const column = (width - 2 * SPACING.lg - SPACING.md) / 2;
  const words = [...leftItems, ...rightItems].map((item) => item.text).join(' ');
  const fontSize = fitWords(words, FONT_SIZE.md, column - 2 * (SPACING.sm + TILE_BORDER), fontScale);

  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [selectedRight, setSelectedRight] = useState<string | null>(null);
  const [matched, setMatched] = useState<Set<number>>(new Set());
  const [wrong, setWrong] = useState(false);
  const answered = useRef(false);
  // The tile tapped first is the question and the second one the answer, so a
  // mismatch is a miss of the first tile's pair only.
  const askedSide = useRef<'L' | 'R'>('L');
  const missed = useRef<Set<number>>(new Set());

  // Evaluate once one tile from each column is picked.
  useEffect(() => {
    if (!selectedLeft || !selectedRight) return;
    const lp = leftItems.find((i) => i.id === selectedLeft);
    const rp = rightItems.find((i) => i.id === selectedRight);
    if (!lp || !rp) return;
    if (lp.pairId === rp.pairId) {
      setMatched((prev) => new Set(prev).add(lp.pairId));
      haptics.success();
      announce(t.exercises.pairMatchedA11y(lp.text, rp.text));
      setSelectedLeft(null);
      setSelectedRight(null);
    } else {
      missed.current.add(askedSide.current === 'L' ? lp.pairId : rp.pairId);
      haptics.error();
      announce(t.exercises.pairWrongA11y);
      setWrong(true);
      const timer = setTimeout(() => {
        setWrong(false);
        setSelectedLeft(null);
        setSelectedRight(null);
      }, 650);
      return () => clearTimeout(timer);
    }
  }, [selectedLeft, selectedRight, leftItems, rightItems, t]);

  // Report completion exactly once, when every pair is matched.
  useEffect(() => {
    if (!answered.current && pairs.length > 0 && matched.size === pairs.length) {
      answered.current = true;
      const missedPairs = pairs.filter((_, i) => missed.current.has(i));
      if (missedPairs.length === 0) onAnswer(true);
      else onAnswer(false, { missedPairs });
    }
  }, [matched, pairs, onAnswer]);

  const stateFor = (item: Item, selectedId: string | null): TileState =>
    matched.has(item.pairId) ? 'matched' : selectedId === item.id ? (wrong ? 'wrong' : 'selected') : 'idle';

  const press = (item: Item, side: 'L' | 'R') => {
    if (disabled || wrong || matched.has(item.pairId)) return;
    // The tile that completes a pair vibrates with the pair's verdict instead.
    if (!(side === 'L' ? selectedRight : selectedLeft)) {
      haptics.light();
      askedSide.current = side;
    }
    if (side === 'L') setSelectedLeft(item.id);
    else setSelectedRight(item.id);
  };

  const renderColumn = (items: Item[], selectedId: string | null, side: 'L' | 'R') => (
    <View style={styles.column}>
      {items.map((item) => {
        const st = stateFor(item, selectedId);
        return (
          <TouchableOpacity
            key={item.id}
            style={[
              styles.tile,
              st === 'selected' && styles.tileSelected,
              st === 'matched' && styles.tileMatched,
              st === 'wrong' && styles.tileWrong,
            ]}
            onPress={() => press(item, side)}
            disabled={disabled || st === 'matched'}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityState={{ selected: st === 'selected', disabled: st === 'matched' }}
            accessibilityLabel={st === 'matched' ? t.exercises.tileMatchedA11y(item.text) : item.text}
          >
            <Text
              style={[
                styles.tileText,
                { fontSize },
                st === 'selected' && styles.tileTextSelected,
                st === 'matched' && styles.tileTextMatched,
                st === 'wrong' && styles.tileTextWrong,
              ]}
            >
              {item.text}
            </Text>
            {/* In the corner and not beside the word, which would lose the width it needs and jump to a second line. */}
            {st === 'matched' && <Ionicons name="checkmark" size={15} color={c.successText} style={styles.check} />}
          </TouchableOpacity>
        );
      })}
    </View>
  );

  return (
    <QuestionScroll>
      <QuestionPrompt
        kicker={bilingualKicker(chrome.exMatchKicker, t.exercises.matchKicker)}
        questionEn={exercisePrompt(exercise, lang) ?? t.exercises.matchInstruction}
      />
      <View style={styles.board}>
        {renderColumn(leftItems, selectedLeft, 'L')}
        {renderColumn(rightItems, selectedRight, 'R')}
      </View>
    </QuestionScroll>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  board: { flexDirection: 'row', gap: SPACING.md, marginTop: SPACING.sm },
  column: { flex: 1, gap: SPACING.sm },
  tile: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', minHeight: 58, paddingVertical: 12, paddingHorizontal: SPACING.sm, borderRadius: RADIUS.md, backgroundColor: c.white, borderWidth: TILE_BORDER, borderColor: c.gray[200], ...SHADOWS.sm },
  tileSelected: { borderColor: c.fire[500], backgroundColor: c.fireSoft },
  tileMatched: { borderColor: c.kurdishSoftBorder, backgroundColor: c.kurdishSoft, shadowOpacity: 0, elevation: 0 },
  tileWrong: { borderColor: c.error, backgroundColor: c.errorBg },
  check: { position: 'absolute', top: 2, right: 3 },
  tileText: { fontWeight: '700', color: c.midnight[800], textAlign: 'center', flexShrink: 1 },
  tileTextSelected: { color: c.fireText },
  tileTextMatched: { color: c.successText },
  tileTextWrong: { color: c.error },
});
