import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Exercise } from '../../data/types';
import { useChrome } from '../../hooks/useChrome';
import { useLang } from '../../i18n/LanguageProvider';
import { useColors } from '../../theme/themeContext';
import { haptics } from '../../utils/haptics';
import { shuffle } from '../../utils/shuffle';
import Prompt from '../lesson/Prompt';
import Icon from '../ui/Icon';
import Press from '../ui/Press';
import Txt from '../ui/Txt';
import { page } from './page';

interface Props { exercise: Exercise; onAnswer: (correct: boolean) => void; disabled: boolean }

type Item = { id: string; pairId: number; text: string };
type TileState = 'open' | 'picked' | 'matched' | 'wrong';

/**
 * Tap a Kurdish word, then its meaning. A matched pair turns green and steps
 * back; a mismatch flashes and lets go. It cannot be failed, only finished.
 */
export default function MatchPairsExercise({ exercise, onAnswer, disabled }: Props) {
  const c = useColors();
  const { t, lang } = useLang();
  const chrome = useChrome();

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

  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [selectedRight, setSelectedRight] = useState<string | null>(null);
  const [matched, setMatched] = useState<Set<number>>(new Set());
  const [wrong, setWrong] = useState(false);
  const answered = useRef(false);

  // Evaluate once one tile from each column is picked.
  useEffect(() => {
    if (!selectedLeft || !selectedRight) return;
    const lp = leftItems.find((i) => i.id === selectedLeft);
    const rp = rightItems.find((i) => i.id === selectedRight);
    if (!lp || !rp) return;
    if (lp.pairId === rp.pairId) {
      setMatched((prev) => new Set(prev).add(lp.pairId));
      haptics.success();
      setSelectedLeft(null);
      setSelectedRight(null);
    } else {
      haptics.error();
      setWrong(true);
      const timer = setTimeout(() => {
        setWrong(false);
        setSelectedLeft(null);
        setSelectedRight(null);
      }, 650);
      return () => clearTimeout(timer);
    }
  }, [selectedLeft, selectedRight, leftItems, rightItems]);

  // Report completion exactly once, when every pair is matched.
  useEffect(() => {
    if (!answered.current && pairs.length > 0 && matched.size === pairs.length) {
      answered.current = true;
      onAnswer(true);
    }
  }, [matched, pairs.length, onAnswer]);

  const stateFor = (item: Item, selectedId: string | null): TileState =>
    matched.has(item.pairId) ? 'matched' : selectedId === item.id ? (wrong ? 'wrong' : 'picked') : 'open';

  const press = (item: Item, side: 'L' | 'R') => {
    if (disabled || wrong || matched.has(item.pairId)) return;
    haptics.light();
    if (side === 'L') setSelectedLeft(item.id);
    else setSelectedRight(item.id);
  };

  const look = (state: TileState) => ({
    open: { ground: c.raised, edge: c.line, ink: c.ink },
    picked: { ground: c.block, edge: c.count, ink: c.onBlock },
    matched: { ground: c.rightWash, edge: c.rightWash, ink: c.rightInk },
    wrong: { ground: c.wrongWash, edge: c.wrong, ink: c.wrongInk },
  })[state];

  const column = (items: Item[], selectedId: string | null, side: 'L' | 'R') => (
    <View style={s.column}>
      {items.map((item) => {
        const state = stateFor(item, selectedId);
        const { ground, edge, ink } = look(state);
        const mark = state === 'matched' ? 'check' : state === 'wrong' ? 'close' : null;
        return (
          <Press
            key={item.id}
            feel="none"
            onPress={() => press(item, side)}
            disabled={disabled || state === 'matched'}
            style={[s.tile, { backgroundColor: ground, borderColor: edge }]}
            accessibilityState={{ selected: state === 'picked', disabled: state === 'matched' }}
            accessibilityLabel={[item.text, state === 'matched' && t.exercises.rightA11y].filter(Boolean).join(', ')}
          >
            {mark && <Icon name={mark} color={ink} size={16} weight={3} />}
            <Txt v={side === 'L' ? 'strong' : 'body'} color={ink} center style={s.text}>{item.text}</Txt>
          </Press>
        );
      })}
    </View>
  );

  return (
    <ScrollView contentContainerStyle={page.scroll} showsVerticalScrollIndicator={false}>
      <Prompt taskKu={chrome.exMatchKicker} task={t.exercises.match} text={t.exercises.matchHint} />
      <View style={s.board}>
        {column(leftItems, selectedLeft, 'L')}
        {column(rightItems, selectedRight, 'R')}
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  board: { flexDirection: 'row', gap: 10 },
  column: { flex: 1, gap: 10 },
  tile: { flexDirection: 'row', gap: 6, minHeight: 60, alignItems: 'center', justifyContent: 'center', paddingVertical: 10, paddingHorizontal: 8, borderWidth: 1.5 },
  text: { flexShrink: 1 },
});
