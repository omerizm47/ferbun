import React from 'react';
import { AccessibilityInfo, Keyboard, Text, TextInput } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeContext } from '../src/theme/themeContext';
import { lightColors } from '../src/theme';
import { LanguageProvider } from '../src/i18n/LanguageProvider';
import { STRINGS } from '../src/i18n/strings';
import { Exercise } from '../src/data/types';
import { CKB_VOCABULARY } from '../src/data/ckb/vocabulary';
import { useProgressStore } from '../src/stores/progressStore';
import { haptics } from '../src/utils/haptics';
import { AnswerHandler } from '../src/components/exercises/answerTypes';
import Question from '../src/components/exercises/Question';
import { isAcceptedOrder, layOutTiles } from '../src/components/exercises/wordOrder';

jest.mock('react-native-reanimated', () => jest.requireActual('react-native-reanimated/mock'));
jest.mock('../src/utils/haptics', () => ({
  haptics: { light: jest.fn(), medium: jest.fn(), selection: jest.fn(), success: jest.fn(), error: jest.fn() },
}));

interface Node { props: Record<string, any>; type: unknown; findAll: (test: (n: Node) => boolean) => Node[]; findByType: (type: unknown) => Node }
interface Rendered { root: Node; update: (el: React.ReactElement) => void; unmount: () => void }
// react-test-renderer ships without types; this is the part of it used here.
const { act, create } = jest.requireActual<{ act: (run: () => unknown) => Promise<void>; create: (el: React.ReactElement) => Rendered }>('react-test-renderer');

const { en } = STRINGS;
const metrics = { frame: { x: 0, y: 0, width: 360, height: 640 }, insets: { top: 24, bottom: 48, left: 0, right: 0 } };
const theme = { colors: lightColors, scheme: 'light' as const, mode: 'light' as const, setMode: () => {}, hydrated: true };
let mounted: Rendered | undefined;
let spoken: string[];

const page = (exercise: Exercise, onAnswer: AnswerHandler, disabled = false) => (
  <SafeAreaProvider initialMetrics={metrics}>
    <ThemeContext.Provider value={theme}>
      <LanguageProvider><Question exercise={exercise} onAnswer={onAnswer} disabled={disabled} keyboardVerticalOffset={0} /></LanguageProvider>
    </ThemeContext.Provider>
  </SafeAreaProvider>
);
async function ask(exercise: Exercise) {
  const onAnswer = jest.fn();
  await act(async () => { mounted?.unmount(); });
  await act(async () => { mounted = create(page(exercise, onAnswer)); });
  return { r: mounted!, onAnswer, answered: () => act(async () => { mounted!.update(page(exercise, onAnswer, true)); }) };
}
const button = (r: Rendered, label: string | RegExp): Node => {
  const [node] = r.root.findAll((n) => typeof n.props.onPress === 'function' && (typeof label === 'string' ? n.props.accessibilityLabel === label : label.test(n.props.accessibilityLabel ?? '')));
  if (!node) throw new Error(`Nothing to press labelled "${label}"`);
  return node;
};
// All presses in one act: the later ones arrive before React has rendered the first.
const press = (...nodes: Node[]) => act(async () => { nodes.forEach((n) => n.props.onPress()); });
const type = (r: Rendered, text: string) => act(async () => { r.root.findByType(TextInput).props.onChangeText(text); });
const texts = (r: Rendered) => r.root.findAll((n) => n.type === Text).map((n) => [n.props.children].flat(Infinity).filter((x) => typeof x === 'string' || typeof x === 'number').join(''));

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
  spoken = [];
  jest.spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions').mockImplementation((text) => { spoken.push(text); });
  jest.spyOn(Keyboard, 'dismiss').mockImplementation(() => {});
});
afterEach(async () => {
  await act(async () => { mounted?.unmount(); });
  mounted = undefined;
  jest.useRealTimers();
});

const base = { id: 'x', lessonId: 'l', order: 1 };
const choice: Exercise = { ...base, type: 'multiple_choice', questionEn: 'dog', options: ['se', 'sê'], correctAnswer: 'se' };
const typed: Exercise = { ...base, type: 'translation', questionEn: 'dog', correctAnswer: 'se' };
const order: Exercise = { ...base, type: 'word_order', questionEn: 'a b c', correctAnswer: ['A b c.', 'B a c.'], words: ['a', 'b', 'c'], distractors: ['d'] };

describe('choosing', () => {
  it.each<[string, Exercise, RegExp, RegExp]>([
    ['one of several', choice, /^se$/, /^sê$/],
    ['true or false', { ...choice, type: 'true_false', options: ['True', 'False'], correctAnswer: 'True' }, /^Rast/, /^Şaş/],
  ])('counts only the first of two quick taps: %s', async (_name, exercise, first, second) => {
    const { r, onAnswer } = await ask(exercise);
    await press(button(r, first), button(r, second));
    expect(onAnswer.mock.calls).toEqual([[true]]);
    expect(haptics.error).not.toHaveBeenCalled();
  });

  it('an option that would stand out shows its first meaning until it is answered, and all of them after', async () => {
    const { r, onAnswer, answered } = await ask({ ...choice, options: ['warm, hot', 'cold', 'new'], correctAnswer: 'warm, hot' });
    expect(texts(r)).toContain('warm');
    expect(texts(r)).not.toContain('warm, hot');
    await press(button(r, 'warm'));
    expect(onAnswer).toHaveBeenCalledWith(true);
    await answered();
    expect(texts(r)).toContain('warm, hot');
  });

  it('that option stays whole in company, and when its first meaning is another option', async () => {
    expect(texts((await ask({ ...choice, options: ['warm, hot', 'cold, cool', 'new'], correctAnswer: 'warm, hot' })).r)).toContain('warm, hot');
    expect(texts((await ask({ ...choice, options: ['warm, hot', 'warm', 'new'], correctAnswer: 'warm, hot' })).r)).toContain('warm, hot');
  });
});

describe('typing', () => {
  it('accepts one submission', async () => {
    const { r, onAnswer } = await ask(typed);
    await type(r, 'se');
    const check = button(r, en.common.check);
    await press(check, check);
    expect(onAnswer.mock.calls).toEqual([[true, undefined]]);
  });

  it('lets a stuck learner ask for the answer, without a buzz', async () => {
    const { r, onAnswer } = await ask(typed);
    await press(button(r, en.exercises.dontKnow));
    expect(onAnswer.mock.calls).toEqual([[false, { gaveUp: true }]]);
    expect(haptics.error).not.toHaveBeenCalled();
  });

  it.each([
    ['a grammar gap needs the exact letters', undefined, [[false, undefined]]],
    ['a vocabulary gap accepts a missing accent with a note', true, [[true, { spelling: 'rojbaş', note: 'accents' }]]],
  ])('%s', async (_name, lenientSpelling, expected) => {
    const { r, onAnswer } = await ask({ ...typed, type: 'fill_blank', correctAnswer: 'rojbaş', lenientSpelling });
    await type(r, 'rojbas');
    await press(button(r, en.common.check));
    expect(onAnswer.mock.calls).toEqual(expected);
  });

  it('a gap accepts the whole word its ending belongs to', async () => {
    const { r, onAnswer } = await ask({ ...typed, type: 'fill_blank', questionKu: 'rojb__', correctAnswer: 'aş' });
    await type(r, 'rojbaş');
    await press(button(r, en.common.check));
    expect(onAnswer.mock.calls[0][0]).toBe(true);
  });

  it('a missed ll in Sorani comes with the spelling it should have had', async () => {
    const taught = new Set(CKB_VOCABULARY.map((w) => w.wordKu));
    const word = [...taught].find((w) => /^\S*ll\S*$/.test(w) && !taught.has(w.replace('ll', 'l')))!;
    const { activeTrack } = useProgressStore.getState();
    useProgressStore.setState({ activeTrack: 'ckb' });
    const { r, onAnswer } = await ask({ ...typed, correctAnswer: word });
    await type(r, word.replace('ll', 'l'));
    await press(button(r, en.common.check));
    expect(onAnswer.mock.calls).toEqual([[false, { spelling: word, note: 'digraph' }]]);
    await act(async () => { useProgressStore.setState({ activeTrack }); });
  });
});

describe('building a sentence', () => {
  it('accepts every listed order, whatever the case and full stop', () => {
    expect(isAcceptedOrder(order, ['a', 'b', 'c'])).toBe(true);
    expect(isAcceptedOrder(order, ['b', 'a', 'c'])).toBe(true);
    expect(isAcceptedOrder(order, ['c', 'a', 'b'])).toBe(false);
    expect(isAcceptedOrder(order, ['a', 'b', 'c', 'd'])).toBe(false);
  });

  it('lays out every word once and never as the finished sentence', () => {
    const noExtra = { ...order, distractors: undefined };
    for (let i = 0; i < 50; i++) {
      const laid = layOutTiles(noExtra).map((tile) => tile.text);
      expect([...laid].sort()).toEqual(['a', 'b', 'c']);
      expect(isAcceptedOrder(noExtra, laid)).toBe(false);
    }
  });

  it('goes word by word, takes one back, and is checked once', async () => {
    const t = en.exercises;
    const { r, onAnswer } = await ask(order);
    await press(button(r, 'a'));
    await press(button(r, 'd'));
    await press(button(r, t.orderPlacedA11y('d', 2)));
    await press(button(r, 'b'));
    await press(button(r, 'c'));
    expect(spoken).toEqual(['a', 'a d', 'a', 'a b', 'a b c'].map(t.orderSentenceA11y));
    expect(button(r, t.orderUsedA11y('a')).props.disabled).toBe(true);
    const check = button(r, en.common.check);
    await press(check, check);
    expect(onAnswer.mock.calls).toEqual([[true]]);
  });

  it('keeps every word tapped in one burst', async () => {
    const { r, onAnswer } = await ask(order);
    await press(button(r, 'c'), button(r, 'a'), button(r, 'b'));
    await press(button(r, en.common.check));
    expect(onAnswer.mock.calls).toEqual([[false]]);
  });
});

describe('matching pairs', () => {
  const pairs = [{ ku: 'se', en: 'dog' }, { ku: 'nan', en: 'bread' }, { ku: 'av', en: 'water' }];
  const board: Exercise = { ...base, type: 'match_pairs', correctAnswer: '', pairs };
  const match = async (r: Rendered, first: string, second: string) => { await press(button(r, first)); await press(button(r, second)); };

  it('is right when no pair was mismatched, and says each pair aloud', async () => {
    const { r, onAnswer } = await ask(board);
    for (const p of pairs) await match(r, p.ku, p.en);
    expect(onAnswer.mock.calls).toEqual([[true]]);
    expect(spoken).toEqual(pairs.map((p) => en.exercises.pairA11y(p.ku, p.en)));
  });

  it('names the pairs that were asked about and missed, from either side, once each', async () => {
    const { r, onAnswer } = await ask(board);
    jest.useFakeTimers();
    const mismatch = async (first: string, second: string) => {
      await match(r, first, second);
      await act(async () => { jest.advanceTimersByTime(700); });
    };
    await mismatch('se', 'bread'); // asked: se
    await mismatch('se', 'water');
    await mismatch('water', 'nan'); // asked: av, from its meaning
    expect(onAnswer).not.toHaveBeenCalled();
    for (const p of pairs) await match(r, p.ku, p.en);
    expect(onAnswer.mock.calls).toEqual([[false, { missedPairs: [pairs[0], pairs[2]] }]]);
  });
});
