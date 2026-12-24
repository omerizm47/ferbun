import React, { useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Exercise } from '../../data/types';
import { announce } from '../../hooks/useAnnounce';
import { useChrome } from '../../hooks/useChrome';
import { useLang } from '../../i18n/LanguageProvider';
import { exercisePrompt } from '../../i18n/content';
import { useColors } from '../../theme/themeContext';
import { haptics } from '../../utils/haptics';
import Prompt from '../lesson/Prompt';
import Press from '../ui/Press';
import Txt from '../ui/Txt';
import AnswerFoot from './AnswerFoot';
import { AnswerHandler } from './answerTypes';
import { page } from './page';
import { WordTile, isAcceptedOrder, layOutTiles } from './wordOrder';

interface Props { exercise: Exercise; onAnswer: AnswerHandler; disabled: boolean }

/**
 * Build a Kurdish sentence out of words: tap one and it joins the end of the
 * sentence, tap it there and it goes back. A used word leaves its place empty,
 * so the others never move under the finger.
 */
export default function WordOrderExercise({ exercise, onAnswer, disabled }: Props) {
  const c = useColors();
  const { t, lang } = useLang();
  const chrome = useChrome();
  // eslint-disable-next-line react-hooks/exhaustive-deps -- laid out once per exercise
  const tiles = useMemo(() => layOutTiles(exercise), [exercise.id]);
  const [placed, setPlaced] = useState<WordTile[]>([]);
  const [right, setRight] = useState<boolean | null>(null);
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

  const check = () => {
    if (disabled || answered.current || placedRef.current.length === 0) return;
    answered.current = true;
    const correct = isAcceptedOrder(exercise, placedRef.current.map((p) => p.text));
    setRight(correct);
    if (correct) haptics.success(); else haptics.error();
    onAnswer(correct);
  };

  const giveUp = () => {
    if (disabled || answered.current) return;
    answered.current = true;
    onAnswer(false, { gaveUp: true });
  };

  const look = right === null
    ? { ground: c.raised, edge: c.line, ink: c.ink }
    : right ? { ground: c.rightWash, edge: c.rightInk, ink: c.rightInk } : { ground: c.wrongWash, edge: c.wrongInk, ink: c.wrongInk };

  return (
    <View style={s.fill}>
      <ScrollView contentContainerStyle={page.scroll} showsVerticalScrollIndicator={false}>
        <Prompt taskKu={chrome.exOrderKicker} task={t.exercises.order} text={exercisePrompt(exercise, lang)} />
        <View style={[s.line, { borderBottomColor: right === null ? c.ink2 : look.edge }]}>
          {placed.length === 0 && <Txt color={c.ink2}>{t.exercises.orderPlaceholder}</Txt>}
          {placed.map((tile, i) => (
            <Press
              key={tile.id}
              feel="none"
              disabled={disabled}
              onPress={() => toggle(tile)}
              style={[s.tile, { backgroundColor: look.ground, borderColor: look.edge }]}
              accessibilityLabel={t.exercises.orderPlacedA11y(tile.text, i + 1)}
              accessibilityHint={disabled ? undefined : t.exercises.orderRemoveHint}
            >
              <Txt v="strong" color={look.ink} style={s.word}>{tile.text}</Txt>
            </Press>
          ))}
        </View>
        <View style={s.bank}>
          {tiles.map((tile) => {
            const used = placed.includes(tile);
            return (
              <Press
                key={tile.id}
                feel="none"
                disabled={disabled || used}
                onPress={() => toggle(tile)}
                style={[s.tile, { backgroundColor: used || disabled ? 'transparent' : c.raised, borderColor: c.line }]}
                accessibilityLabel={used ? t.exercises.orderUsedA11y(tile.text) : tile.text}
                accessibilityHint={disabled || used ? undefined : t.exercises.orderAddHint}
                accessibilityState={{ disabled: disabled || used }}
              >
                <Txt v="strong" color={disabled ? c.ink2 : c.ink} style={[s.word, used && s.gone]}>{tile.text}</Txt>
              </Press>
            );
          })}
        </View>
      </ScrollView>
      {!disabled && <AnswerFoot onCheck={check} onDontKnow={giveUp} disabled={placed.length === 0} />}
    </View>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  /** Two rows high from the start, so a growing sentence does not push the words away. */
  line: { flexDirection: 'row', flexWrap: 'wrap', alignContent: 'flex-start', gap: 8, minHeight: 124, paddingBottom: 12, borderBottomWidth: 1.5 },
  bank: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  tile: { minHeight: 52, justifyContent: 'center', paddingHorizontal: 14, paddingVertical: 8, borderWidth: 1.5 },
  word: { fontSize: 19, lineHeight: 26 },
  /** Not a transparent colour: Android paints that text black. */
  gone: { opacity: 0 },
});
