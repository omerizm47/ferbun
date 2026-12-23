import React from 'react';
import { AccessibilityInfo, Keyboard, Modal, ScrollView, StatusBar, StyleSheet, Text, TextInput } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeContext } from '../src/theme/themeContext';
import { FONT_SIZE, darkColors, lightColors } from '../src/theme';
import { LanguageProvider } from '../src/i18n/LanguageProvider';
import { STRINGS } from '../src/i18n/strings';
import { Lang } from '../src/i18n/types';
import { Exercise } from '../src/data/types';
import { ALL_BADGES } from '../src/data/badges';
import { CKB_VOCABULARY } from '../src/data/ckb/vocabulary';
import { useProgressStore } from '../src/stores/progressStore';
import { haptics } from '../src/utils/haptics';
import AnswerSheet from '../src/components/ui/AnswerSheet';
import AnimatedProgressBar from '../src/components/ui/AnimatedProgressBar';
import BadgeCard from '../src/components/ui/BadgeCard';
import Button from '../src/components/ui/Button';
import CelebrationOverlay, { Celebration } from '../src/components/ui/CelebrationOverlay';
import CoachMark from '../src/components/ui/CoachMark';
import { longestWord } from '../src/components/flashcards/textFit';
import FillBlankExercise from '../src/components/exercises/FillBlankExercise';
import MatchPairsExercise from '../src/components/exercises/MatchPairsExercise';
import MultipleChoiceExercise from '../src/components/exercises/MultipleChoiceExercise';
import TranslationExercise from '../src/components/exercises/TranslationExercise';
import TrueFalseExercise from '../src/components/exercises/TrueFalseExercise';
import WordOrderExercise from '../src/components/exercises/WordOrderExercise';
import { isAcceptedOrder, layOutTiles } from '../src/components/exercises/wordOrder';

jest.mock('react-native-reanimated', () => jest.requireActual('react-native-reanimated/mock'));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('../src/utils/haptics', () => ({
  haptics: { light: jest.fn(), medium: jest.fn(), selection: jest.fn(), success: jest.fn(), error: jest.fn() },
}));

interface Node {
  props: Record<string, any>;
  type: unknown;
  children: (Node | string)[];
  findAll: (test: (n: Node) => boolean) => Node[];
  findByType: (type: unknown) => Node;
}
interface Rendered {
  root: Node;
  update: (el: React.ReactElement) => void;
  unmount: () => void;
}
// react-test-renderer ships without types; this is the part of it used here.
const { act, create } = jest.requireActual<{
  act: (run: () => unknown) => Promise<void>;
  create: (el: React.ReactElement) => Rendered;
}>('react-test-renderer');

const h = React.createElement;
const metrics = { frame: { x: 0, y: 0, width: 360, height: 640 }, insets: { top: 24, bottom: 48, left: 0, right: 0 } };
let mounted: Rendered | undefined;

function wrap(el: React.ReactElement, scheme: 'light' | 'dark' = 'light') {
  const theme = { colors: scheme === 'dark' ? darkColors : lightColors, scheme, mode: scheme, setMode: () => {}, hydrated: true };
  return h(SafeAreaProvider, { initialMetrics: metrics }, h(ThemeContext.Provider, { value: theme }, h(LanguageProvider, null, el)));
}

async function render(el: React.ReactElement, lang: Lang = 'en'): Promise<Rendered> {
  await AsyncStorage.setItem('@ferbun_lang', lang);
  let out!: Rendered;
  await act(async () => { out = create(wrap(el)); });
  mounted = out;
  return out;
}

/** Pressable things with this accessibility label, outermost wrapper of each. */
const pressables = (r: Rendered, label: string) =>
  r.root.findAll((n) => typeof n.props.onPress === 'function' && n.props.accessibilityLabel === label);
const press = async (...nodes: Node[]) => {
  // Both presses in one act: the second arrives before React has rendered the first.
  await act(async () => { nodes.forEach((n) => n.props.onPress()); });
};
const byLabel = (r: Rendered, label: string): Node => {
  const [node] = pressables(r, label);
  if (!node) throw new Error(`No pressable labelled "${label}"`);
  return node;
};
const texts = (r: Rendered) =>
  r.root.findAll((n) => n.type === Text).map((n) => [n.props.children].flat(Infinity).filter((x) => x != null && x !== false).join(''));

let spoken: string[];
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

const choice: Exercise = {
  id: 'x1', lessonId: 'l', order: 1, type: 'multiple_choice',
  questionEn: 'dog', options: ['se', 'sê'], correctAnswer: 'se',
};
const typed: Exercise = { id: 'x2', lessonId: 'l', order: 1, type: 'translation', questionEn: 'dog', correctAnswer: 'se' };
const order: Exercise = {
  id: 'x3', lessonId: 'l', order: 1, type: 'word_order',
  questionEn: 'a b c', correctAnswer: ['A b c.', 'B a c.'], words: ['a', 'b', 'c'], distractors: ['d'],
};

describe('Button', () => {
  it('is a labelled button and vibrates once per tap', async () => {
    const onPress = jest.fn();
    const r = await render(h(Button, { label: 'Check', onPress }));
    const button = r.root.findAll((n) => n.props.accessibilityRole === 'button')[0];
    expect(button.props.accessibilityLabel).toBe('Check');
    await press(byLabel(r, 'Check'));
    expect(onPress).toHaveBeenCalledTimes(1);
    const calls = Object.values(haptics).reduce((n, fn) => n + (fn as jest.Mock).mock.calls.length, 0);
    expect(calls).toBe(1);
  });
});

describe('AnimatedProgressBar', () => {
  it('has a name and a value', async () => {
    const r = await render(h(AnimatedProgressBar, { progress: 0.4 }));
    const bar = r.root.findAll((n) => n.props.accessibilityRole === 'progressbar')[0];
    expect(bar.props.accessibilityLabel).toBe(STRINGS.en.common.progressA11y);
    expect(bar.props.accessibilityValue).toMatchObject({ min: 0, max: 100, now: 40 });
  });
});

describe('AnswerSheet', () => {
  it('speaks the verdict, the right answer and the explanation', async () => {
    await render(h(AnswerSheet, { correct: false, bottomInset: 0, correctAnswer: 'sê', explanation: 'Three is sê.' }));
    expect(spoken).toEqual([`${STRINGS.en.feedback.wrong}. ${STRINGS.en.feedback.answerA11y('sê')}. Three is sê.`]);
  });

  it('does not repeat the answer after a right one', async () => {
    const r = await render(h(AnswerSheet, { correct: true, bottomInset: 0, correctAnswer: 'sê' }));
    expect(spoken).toEqual([STRINGS.en.feedback.correct]);
    expect(texts(r)).not.toContain('sê');
  });

  it('gives the answer without a verdict when the learner gave up', async () => {
    const r = await render(h(AnswerSheet, { correct: false, gaveUp: true, bottomInset: 0, correctAnswer: 'sê' }));
    expect(spoken[0]).toBe(`${STRINGS.en.feedback.gaveUp}. ${STRINGS.en.feedback.answerA11y('sê')}`);
    expect(texts(r)).toContain('sê');
    expect(texts(r)).not.toContain(STRINGS.en.feedback.wrong.toUpperCase());
  });

  it('uppercases Turkish with a dotted İ', async () => {
    // A gloss with an i in it, whatever the catalogue says today.
    const gloss = jest.replaceProperty(STRINGS.tr.feedback, 'wrong', 'Tam değil');
    const r = await render(h(AnswerSheet, { correct: false, bottomInset: 0 }), 'tr');
    expect(texts(r)).toContain('TAM DEĞİL');
    gloss.restore();
  });
});

describe('choosing an option', () => {
  it.each([
    ['multiple choice', MultipleChoiceExercise, choice, 'se', 'sê'],
    ['true or false', TrueFalseExercise, { ...choice, type: 'true_false', options: ['True', 'False'], correctAnswer: 'True' } as Exercise, 'rast', 'şaş'],
  ])('counts only the first of two quick taps: %s', async (_name, Component, exercise, first, second) => {
    const onAnswer = jest.fn();
    const r = await render(h(Component, { exercise, onAnswer, disabled: false }));
    const all = r.root.findAll((n) => typeof n.props.onPress === 'function' && !!n.props.accessibilityLabel);
    const find = (part: string) => all.find((n) => n.props.accessibilityLabel.toLowerCase().startsWith(part))!;
    await press(find(first), find(second));
    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(haptics.success).toHaveBeenCalledTimes(1);
    expect(haptics.error).not.toHaveBeenCalled();
  });

  it('names the outcome on each option afterwards', async () => {
    const props = { exercise: choice, onAnswer: jest.fn() };
    const r = await render(h(MultipleChoiceExercise, { ...props, disabled: false }));
    await press(byLabel(r, 'sê'));
    await act(async () => { r.update(wrap(h(MultipleChoiceExercise, { ...props, disabled: true }))); });
    expect(r.root.findAll((n) => n.props.accessibilityLabel === STRINGS.en.exercises.optionCorrectA11y('se')).length).toBeGreaterThan(0);
    expect(r.root.findAll((n) => n.props.accessibilityLabel === STRINGS.en.exercises.optionWrongA11y('sê')).length).toBeGreaterThan(0);
  });
});

describe('matching pairs', () => {
  it('says whether two tiles match and vibrates once for the pair', async () => {
    const exercise: Exercise = {
      id: 'x4', lessonId: 'l', order: 1, type: 'match_pairs', correctAnswer: '',
      pairs: [{ ku: 'se', en: 'dog' }, { ku: 'sê', en: 'three' }],
    };
    const r = await render(h(MatchPairsExercise, { exercise, onAnswer: jest.fn(), disabled: false }));
    await press(byLabel(r, 'se'));
    await press(byLabel(r, 'dog'));
    expect(spoken).toEqual([STRINGS.en.exercises.pairMatchedA11y('se', 'dog')]);
    expect(haptics.light).toHaveBeenCalledTimes(1);
    expect(haptics.success).toHaveBeenCalledTimes(1);
    // The check mark takes no width from the word, which would jump to a second line.
    const checks = r.root.findAll((n) => n.props.name === 'checkmark');
    expect(checks.map((n) => StyleSheet.flatten(n.props.style).position)).toEqual(['absolute', 'absolute']);
  });

  it('keeps every word in one piece in large text, in one size for the whole board', async () => {
    const exercise: Exercise = {
      id: 'x5', lessonId: 'l', order: 1, type: 'match_pairs', correctAnswer: '',
      pairs: [{ ku: 'mamoste', en: 'schoolteacher' }, { ku: 'nan', en: 'bread' }],
    };
    const sizes = async (width: number, fontScale: number) => {
      const spy = jest.spyOn(jest.requireActual('react-native'), 'useWindowDimensions').mockReturnValue({ width, height: 800, fontScale, scale: 2 });
      const r = await render(h(MatchPairsExercise, { exercise, onAnswer: jest.fn(), disabled: false }));
      const found = ['mamoste', 'nan', 'schoolteacher', 'bread'].map((word) =>
        StyleSheet.flatten(r.root.findAll((n) => (n.type as unknown) === 'Text' && n.props.children === word)[0].props.style).fontSize);
      await act(async () => r.unmount());
      spy.mockRestore();
      return [...new Set(found)];
    };
    expect(await sizes(402, 1)).toEqual([FONT_SIZE.md]);
    const [size, ...others] = await sizes(320, 2);
    expect(others).toEqual([]);
    expect(size * 2 * longestWord('schoolteacher')).toBeLessThanOrEqual((320 - 48 - 16) / 2 - 19);
  });
});

describe('typed questions', () => {
  const field = (r: Rendered) => r.root.findByType(TextInput);

  it('names the field and accepts one submission', async () => {
    const onAnswer = jest.fn();
    const r = await render(h(TranslationExercise, { exercise: typed, onAnswer, disabled: false }));
    expect(field(r).props.accessibilityLabel).toBe(STRINGS.en.exercises.answerFieldA11y);
    await act(async () => { field(r).props.onChangeText('se'); });
    const check = byLabel(r, STRINGS.en.common.check);
    await press(check, check);
    expect(onAnswer.mock.calls).toEqual([[true, undefined]]);
  });

  it('lets a stuck learner ask for the answer', async () => {
    const onAnswer = jest.fn();
    const r = await render(h(TranslationExercise, { exercise: typed, onAnswer, disabled: false }));
    await press(byLabel(r, STRINGS.en.exercises.dontKnow));
    expect(onAnswer.mock.calls).toEqual([[false, { gaveUp: true }]]);
    expect(haptics.error).not.toHaveBeenCalled();
  });

  it.each([
    ['a grammar blank needs the exact letters', undefined, [[false, undefined]]],
    ['a vocabulary blank accepts a missing accent with a note', true, [[true, { spelling: 'rojbaş', note: 'accents' }]]],
  ])('%s', async (_name, lenientSpelling, expected) => {
    const onAnswer = jest.fn();
    const exercise: Exercise = { ...typed, type: 'fill_blank', correctAnswer: 'rojbaş', lenientSpelling };
    const r = await render(h(FillBlankExercise, { exercise, onAnswer, disabled: false }));
    await act(async () => { field(r).props.onChangeText('rojbas'); });
    await press(byLabel(r, STRINGS.en.common.check));
    expect(onAnswer.mock.calls).toEqual(expected);
  });
});

describe('fill in the blank', () => {
  it('accepts the word the missing ending belongs to', async () => {
    const onAnswer = jest.fn();
    const exercise: Exercise = { ...typed, type: 'fill_blank', questionKu: 'rojb__', correctAnswer: 'aş' };
    const r = await render(h(FillBlankExercise, { exercise, onAnswer, disabled: false }));
    await act(async () => { r.root.findByType(TextInput).props.onChangeText('rojbaş'); });
    await press(byLabel(r, STRINGS.en.common.check));
    expect(onAnswer.mock.calls[0][0]).toBe(true);
  });
});

describe('typed questions in Sorani', () => {
  // A taught word with an ll whose single-l spelling is not another taught word.
  const taught = new Set(CKB_VOCABULARY.map((w) => w.wordKu));
  const word = CKB_VOCABULARY.map((w) => w.wordKu).find((w) => /^\S*ll\S*$/.test(w) && !taught.has(w.replace('ll', 'l')))!;
  const track = useProgressStore.getState().activeTrack;
  afterEach(async () => { await act(async () => { useProgressStore.setState({ activeTrack: track }); }); });

  it('reports a missed ll with the spelling it should have had', async () => {
    useProgressStore.setState({ activeTrack: 'ckb' });
    const onAnswer = jest.fn();
    const r = await render(h(TranslationExercise, { exercise: { ...typed, correctAnswer: word }, onAnswer, disabled: false }));
    await act(async () => { r.root.findByType(TextInput).props.onChangeText(word.replace('ll', 'l')); });
    await press(byLabel(r, STRINGS.en.common.check));
    expect(onAnswer.mock.calls).toEqual([[false, { spelling: word, note: 'digraph' }]]);
  });
});

describe('word order', () => {
  it('accepts every listed order, whatever the case and full stop', () => {
    expect(isAcceptedOrder(order, ['a', 'b', 'c'])).toBe(true);
    expect(isAcceptedOrder(order, ['b', 'a', 'c'])).toBe(true);
    expect(isAcceptedOrder(order, ['c', 'a', 'b'])).toBe(false);
    expect(isAcceptedOrder(order, ['a', 'b', 'c', 'd'])).toBe(false);
  });

  it('lays out every tile once and never as the finished sentence', () => {
    const noExtra = { ...order, distractors: undefined };
    for (let i = 0; i < 50; i++) {
      const laid = layOutTiles(noExtra).map((tile) => tile.text);
      expect([...laid].sort()).toEqual(['a', 'b', 'c']);
      expect(isAcceptedOrder(noExtra, laid)).toBe(false);
    }
  });

  it('builds the sentence tile by tile, takes one back, and checks it', async () => {
    const t = STRINGS.en.exercises;
    const onAnswer = jest.fn();
    const r = await render(h(WordOrderExercise, { exercise: order, onAnswer, disabled: false }));
    await press(byLabel(r, 'a'));
    await press(byLabel(r, 'd'));
    await press(byLabel(r, t.orderPlacedA11y('d', 2)));
    await press(byLabel(r, 'b'));
    await press(byLabel(r, 'c'));
    expect(spoken).toEqual(['a', 'a d', 'a', 'a b', 'a b c'].map(t.orderSentenceA11y));
    expect(byLabel(r, t.orderUsedA11y('a')).props.disabled).toBe(true);
    const check = byLabel(r, STRINGS.en.common.check);
    await press(check, check);
    expect(onAnswer.mock.calls).toEqual([[true]]);
  });

  it('keeps every tile tapped in one burst', async () => {
    const onAnswer = jest.fn();
    const r = await render(h(WordOrderExercise, { exercise: order, onAnswer, disabled: false }));
    await press(byLabel(r, 'c'), byLabel(r, 'a'), byLabel(r, 'b'));
    await press(byLabel(r, STRINGS.en.common.check));
    expect(spoken[2]).toBe(STRINGS.en.exercises.orderSentenceA11y('c a b'));
    expect(onAnswer.mock.calls).toEqual([[false]]);
  });
});

describe('the verdict on matching pairs', () => {
  const exercise: Exercise = {
    id: 'x5', lessonId: 'l', order: 1, type: 'match_pairs', correctAnswer: '',
    pairs: [{ ku: 'se', en: 'dog' }, { ku: 'nan', en: 'bread' }, { ku: 'av', en: 'water' }],
  };
  const match = async (r: Rendered, first: string, second: string) => {
    await press(byLabel(r, first));
    await press(byLabel(r, second));
  };

  it('is right when no pair was mismatched', async () => {
    const onAnswer = jest.fn();
    const r = await render(h(MatchPairsExercise, { exercise, onAnswer, disabled: false }));
    for (const p of exercise.pairs!) await match(r, p.ku, p.en);
    expect(onAnswer.mock.calls).toEqual([[true]]);
  });

  it('names the pairs that were asked about and mismatched, from either side, once each', async () => {
    const onAnswer = jest.fn();
    const r = await render(h(MatchPairsExercise, { exercise, onAnswer, disabled: false }));
    jest.useFakeTimers();
    const mismatch = async (first: string, second: string) => {
      await match(r, first, second);
      await act(async () => { jest.advanceTimersByTime(700); });
    };
    await mismatch('se', 'bread'); // asked: se
    await mismatch('se', 'water');
    await mismatch('water', 'nan'); // asked: av, from its meaning
    expect(onAnswer).not.toHaveBeenCalled();
    for (const p of exercise.pairs!) await match(r, p.ku, p.en);
    expect(onAnswer.mock.calls).toEqual([[false, { missedPairs: [exercise.pairs![0], exercise.pairs![2]] }]]);
  });
});

describe('an option that would stand out', () => {
  const show = async (options: string[], correctAnswer: string) => {
    const exercise: Exercise = { id: 'x6', lessonId: 'l', order: 1, type: 'multiple_choice', questionKu: 'germ', options, correctAnswer };
    const onAnswer = jest.fn();
    const r = await render(h(MultipleChoiceExercise, { exercise, onAnswer, disabled: false }));
    return { r, onAnswer, answered: () => wrap(h(MultipleChoiceExercise, { exercise, onAnswer, disabled: true })) };
  };

  it('shows its first meaning until it is answered, and all of them after', async () => {
    const { r, onAnswer, answered } = await show(['warm, hot', 'cold', 'new'], 'warm, hot');
    expect(texts(r)).toContain('warm');
    expect(texts(r)).not.toContain('warm, hot');
    await press(byLabel(r, 'warm'));
    expect(onAnswer).toHaveBeenCalledWith(true);
    await act(async () => { r.update(answered()); });
    expect(texts(r)).toContain('warm, hot');
  });

  it('stays whole in company, and when its first meaning is another option', async () => {
    expect(texts((await show(['warm, hot', 'cold, cool', 'new'], 'warm, hot')).r)).toContain('warm, hot');
    expect(texts((await show(['warm, hot', 'warm', 'new'], 'warm, hot')).r)).toContain('warm, hot');
    expect(texts((await show(['warm, hot', 'cold', 'new'], 'cold')).r)).toContain('warm, hot');
  });
});

describe('CelebrationOverlay', () => {
  it('does not let a double tap skip a celebration nobody has seen yet', async () => {
    const queue: Celebration[] = [{ kind: 'badge', badgeId: 'streak_3' }, { kind: 'badge', badgeId: 'streak_7' }];
    const r = await render(h(Text, null, ''));
    jest.useFakeTimers();
    let shown = 0;
    const show = () => wrap(h(CelebrationOverlay, { celebration: queue[shown] ?? null, onDismiss }));
    const onDismiss = jest.fn(() => { shown += 1; });
    const close = () => r.root.findByType(Modal).props.onRequestClose();

    await act(async () => { r.update(show()); });
    await act(async () => { jest.advanceTimersByTime(600); });
    await act(async () => { close(); close(); });
    expect(onDismiss).toHaveBeenCalledTimes(1);

    await act(async () => { r.update(show()); });
    await act(async () => { close(); });
    expect(onDismiss).toHaveBeenCalledTimes(1);
    await act(async () => { jest.advanceTimersByTime(600); });
    await act(async () => { close(); });
    expect(onDismiss).toHaveBeenCalledTimes(2);
  });
});

describe('a celebration in large text', () => {
  it('scrolls its words, keeps the button beside them and closes from both', async () => {
    const r = await render(h(Text, null, ''));
    jest.useFakeTimers();
    const onDismiss = jest.fn();
    const more = ['perfect_lesson', 'combo_master'];
    await act(async () => { r.update(wrap(h(CelebrationOverlay, { celebration: { kind: 'badge', badgeId: 'ten_lessons', more }, onDismiss }))); });
    const words = r.root.findByType(ScrollView);
    const inside = (n: Node, test: (d: Node) => boolean) => n.findAll(test).length > 0;
    const isButton = (n: Node) => n.props.accessibilityRole === 'button';
    expect(inside(words, (n) => n.props.accessibilityRole === 'header')).toBe(true);
    expect(inside(words, isButton)).toBe(false);
    expect(inside(r.root, isButton)).toBe(true);

    const tapWords = () => words.findAll((n) => typeof n.props.onPress === 'function' && n.props.accessible === false)[0].props.onPress();
    await act(async () => { jest.advanceTimersByTime(600); });
    await act(async () => { tapWords(); });
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});

describe('several things won at once', () => {
  it('names a streak tier with its badge, and all badges of one screen', async () => {
    const name = (id: string) => ALL_BADGES.find((b) => b.id === id)!.nameEn;
    const show = (celebration: Celebration) => h(CelebrationOverlay, { celebration, onDismiss: jest.fn() });
    const tier = { min: 3, max: 6, label: 'Spark' } as Extract<Celebration, { kind: 'streak' }>['tier'];
    const r = await render(show({ kind: 'streak', tier, badgeId: 'streak_3' }));
    expect(haptics.success).toHaveBeenCalledTimes(1);
    expect(texts(r)).toEqual(expect.arrayContaining([
      STRINGS.en.profile.tiers.spark, `${STRINGS.en.celebration.newBadge}: ${name('streak_3')}`,
    ]));
    expect(r.root.findByType(StatusBar).props.barStyle).toBe('light-content');

    await act(async () => { r.update(wrap(show({ kind: 'badge', badgeId: 'ten_lessons', more: ['streak_7'] }))); });
    expect(texts(r)).toEqual(expect.arrayContaining([
      STRINGS.en.celebration.newBadges.toUpperCase(), `${name('ten_lessons')}\n${name('streak_7')}`,
    ]));
    const spokenOnce = r.root.findAll((n) => n.props.accessibilityRole === 'header' && typeof n.props.accessibilityLabel === 'string')[0];
    expect(spokenOnce.props.accessibilityLabel).toContain(`${name('ten_lessons')}, ${name('streak_7')}`);
  });
});

describe('CoachMark', () => {
  it('hides neither its text nor its buttons inside a pressable that is an element of its own', async () => {
    const onSkip = jest.fn();
    const steps = [1, 2].map((n) => ({ icon: 'flame' as const, title: `Step ${n}`, description: 'Text' }));
    const r = await render(h(CoachMark, { visible: true, steps, step: 0, onNext: jest.fn(), onSkip }));
    const isSkip = (n: Node) => n.props.onPress === onSkip;
    const isTitle = (n: Node) => n.type === Text && n.props.children === 'Step 1';
    // iOS reads such a pressable as one element, and nothing inside it can be reached.
    const swallowing = r.root.findAll(
      (n) => typeof n.props.onPress === 'function' && !isSkip(n) && n.props.accessible !== false
        && n.findAll((d) => isSkip(d) || isTitle(d)).length > 0,
    );
    expect(swallowing).toHaveLength(0);
    expect(r.root.findAll((n) => isSkip(n) && n.props.accessibilityRole === 'button').length).toBeGreaterThan(0);
    expect(r.root.findAll(isTitle).length).toBeGreaterThan(0);
  });
});

describe('BadgeCard', () => {
  const def = ALL_BADGES.find((b) => b.id === 'ten_lessons')!;

  it('shows how far a locked badge has come', async () => {
    const r = await render(h(BadgeCard, { def, earned: false, progress: { current: 6, target: 10 } }));
    expect(texts(r)).toContain('6 / 10');
    const card = r.root.findAll((n) => typeof n.props.accessibilityLabel === 'string' && n.props.accessibilityLabel.startsWith(def.nameEn))[0];
    expect(card.props.accessibilityLabel).toContain(STRINGS.en.badges.towardA11y(6, 10));
  });

  it('shows no count on an earned badge or one won in a single go', async () => {
    const r = await render(h(BadgeCard, { def, earned: true, progress: { current: 10, target: 10 } }));
    expect(texts(r).some((s) => s.includes('/'))).toBe(false);
    await act(async () => { r.update(wrap(h(BadgeCard, { def, earned: false, progress: { current: 0, target: 1 } }))); });
    expect(texts(r).some((s) => s.includes('0 / 1'))).toBe(false);
  });
});
