/** Word Marathon: buttons and swipes, the correction, the clock, pausing, leaving, and the result. */
import React from 'react';
import { AccessibilityInfo, AppState, StyleSheet, Text } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CommonActions, NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PanGestureHandler, State } from 'react-native-gesture-handler';
import { ThemeContext } from '../src/theme/themeContext';
import { RAPID_FIRE_MIN_RIGHT, darkColors, lightColors } from '../src/theme';
import { LanguageProvider } from '../src/i18n/LanguageProvider';
import { STRINGS } from '../src/i18n/strings';
import { vocabGloss } from '../src/i18n/content';
import { Lang } from '../src/i18n/types';
import { VocabWord } from '../src/data/types';
import { KMR_CHROME } from '../src/data/chrome';
import { getTrack } from '../src/data/tracks';
import { useProgressStore } from '../src/stores/progressStore';
import { playSound } from '../src/utils/sounds';
import PlayPanel from '../src/components/marathon/PlayPanel';
import { Round, ROUND_LIMIT_SECONDS, START_SECONDS, UNTIMED_CARDS } from '../src/components/marathon/round';
import { CORRECTION_MS } from '../src/components/marathon/useMarathon';
import RapidFireScreen from '../src/screens/RapidFireScreen';

jest.mock('react-native-reanimated', () => jest.requireActual('react-native-reanimated/mock'));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('../src/utils/sounds', () => ({ playSound: jest.fn() }));
jest.mock('../src/utils/haptics', () => ({
  haptics: { light: jest.fn(), medium: jest.fn(), selection: jest.fn(), success: jest.fn(), error: jest.fn() },
}));

interface Node {
  props: Record<string, any>;
  type: unknown;
  findAll: (test: (n: Node) => boolean) => Node[];
}
interface Rendered {
  root: Node;
  unmount: () => void;
}
// react-test-renderer ships without types; this is the part of it used here.
const { act, create } = jest.requireActual<{
  act: (run: () => unknown) => Promise<void>;
  create: (el: React.ReactElement) => Rendered;
}>('react-test-renderer');

const { en, tr } = STRINGS;
const kmr = getTrack('kmr').content;
const Stack = createNativeStackNavigator();
const nav = createNavigationContainerRef<any>();
const Nothing = () => null;
const store = () => useProgressStore.getState();
const metrics = { frame: { x: 0, y: 0, width: 360, height: 640 }, insets: { top: 24, bottom: 48, left: 0, right: 0 } };

let r: Rendered;
let spoken: string[];
let screenReader: boolean;
let setAppState: (state: string) => void;

const screen = (width: number, height: number, fontScale: number) =>
  jest.spyOn(jest.requireActual('react-native'), 'useWindowDimensions').mockReturnValue({ width, height, fontScale, scale: 2 });

async function open(lang: Lang = 'en', scheme: 'light' | 'dark' = 'light') {
  await AsyncStorage.setItem('@ferbun_lang', lang);
  const theme = { colors: scheme === 'dark' ? darkColors : lightColors, scheme, mode: scheme, setMode: () => {}, hydrated: true };
  await act(async () => {
    r = create(
      <SafeAreaProvider initialMetrics={metrics}>
        <ThemeContext.Provider value={theme}>
          <LanguageProvider>
            <NavigationContainer ref={nav}>
              <Stack.Navigator>
                <Stack.Screen name="Home" component={Nothing} />
                <Stack.Screen name="RapidFire" component={RapidFireScreen} />
                <Stack.Screen name="Flashcard" component={Nothing} />
              </Stack.Navigator>
            </NavigationContainer>
          </LanguageProvider>
        </ThemeContext.Provider>
      </SafeAreaProvider>,
    );
  });
  await act(async () => { nav.navigate('RapidFire'); });
}

const textOf = (n: Node) => [n.props.children].flat(Infinity).filter((x) => x != null && x !== false).join('');
const texts = () => r.root.findAll((n) => n.type === Text).map(textOf);
const buttons = (label: string) =>
  r.root.findAll((n) => typeof n.props.onPress === 'function' && n.type !== Text && (n.props.accessibilityLabel ?? n.props.label) === label);
const press = async (label: string, times = 1) => {
  const [button] = buttons(label);
  if (!button) throw new Error(`No button "${label}"`);
  await act(async () => { for (let i = 0; i < times; i++) button.props.onPress(); });
};
const wait = async (ms: number) => { await act(async () => { jest.advanceTimersByTime(ms); }); };
const round = (): Round => r.root.findAll((n) => n.type === PlayPanel)[0].props.round;
const answer = async (right: boolean) =>
  press(right === round().card.isCandidateCorrect ? en.marathon.correctA11y : en.marathon.wrongA11y);
const addWords = (words: VocabWord[]) => useProgressStore.setState({
  vocabMastery: Object.fromEntries(words.map((w) =>
    [w.id, { vocabId: w.id, masteryLevel: 2, nextReviewAt: new Date(Date.now() + 9 * 86_400_000).toISOString() }])),
});

beforeEach(async () => {
  await AsyncStorage.clear();
  await store().resetProgress();
  store().setActiveTrack('kmr');
  useProgressStore.setState({ rapidFireBest: {} });
  jest.clearAllMocks();
  spoken = [];
  screenReader = false;
  // Without this the test window has twice the normal text size.
  screen(360, 640, 1);
  jest.spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions').mockImplementation((text) => { spoken.push(text); });
  jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockImplementation(async () => screenReader);
  const listeners = new Set<(state: string) => void>();
  setAppState = (state) => listeners.forEach((listener) => listener(state));
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_, listener) => {
    listeners.add(listener as (state: string) => void);
    return { remove: () => listeners.delete(listener as (state: string) => void) } as any;
  });
  jest.useFakeTimers();
});
afterEach(async () => {
  await act(async () => { r?.unmount(); });
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('the start screen', () => {
  it('says which words are asked, and asks no others', async () => {
    const met = kmr.vocabulary.slice(40, 55);
    addWords(met);
    await open();
    expect(texts()).toEqual(expect.arrayContaining([
      en.marathon.howTo(START_SECONDS, ROUND_LIMIT_SECONDS), en.marathon.askedMet(15), en.marathon.bestScore(0),
    ]));
    await press(en.marathon.start);
    for (let i = 0; i < 20; i++) {
      expect(met).toContain(round().card.word);
      await answer(true);
    }
  });

  it('says so when words the learner has not met are mixed in', async () => {
    addWords(kmr.vocabulary.slice(-2));
    await open('tr');
    expect(texts()).toContain(tr.marathon.askedToppedUp(2));
  });

  it('shows the best score of this track only', async () => {
    useProgressStore.setState({ rapidFireBest: { ckb: 45, kmr: 7 } });
    await open();
    expect(texts()).toContain(en.marathon.bestScore(7));
  });

  it('with a screen reader on there is only the round without a clock', async () => {
    screenReader = true;
    await open();
    expect(texts()).toContain(en.marathon.howToUntimed(UNTIMED_CARDS));
    expect(buttons(en.marathon.startUntimed)).toHaveLength(0);
    await press(en.marathon.start);
    expect(round().timed).toBe(false);
    const { card } = round();
    expect(spoken).toContain(`${card.word.wordKu}. ${card.candidateMeaning}`);
  });
});

describe('playing', () => {
  it('a button answers one card, however fast it is tapped', async () => {
    await open();
    await press(en.marathon.start);
    await press(round().card.isCandidateCorrect ? en.marathon.correctA11y : en.marathon.wrongA11y, 2);
    expect(round()).toMatchObject({ asked: 1, right: 1 });
    await answer(true);
    expect(round()).toMatchObject({ asked: 2, right: 2 });
  });

  it('a swipe answers too: right for correct, left for wrong', async () => {
    await open();
    await press(en.marathon.start);
    const translationX = round().card.isCandidateCorrect ? 200 : -200;
    const [handler] = r.root.findAll((n) => n.type === PanGestureHandler);
    await act(async () => { handler.props.onHandlerStateChange({ nativeEvent: { state: State.END, translationX, velocityX: 0 } }); });
    expect(round()).toMatchObject({ asked: 1, right: 1 });
  });

  it('after a mistake the right meaning is shown and said while the clock waits', async () => {
    await open();
    await press(en.marathon.start);
    const { word } = round().card;
    await answer(false);
    expect(texts()).toEqual(expect.arrayContaining([en.feedback.wrong, en.marathon.rightPair, word.wordKu, vocabGloss(word, 'en')]));
    expect(spoken[spoken.length - 1]).toContain(`${word.wordKu}: ${vocabGloss(word, 'en')}`);
    const { left } = round();
    await wait(CORRECTION_MS - 100);
    expect(round()).toMatchObject({ phase: 'correcting', left });
    await wait(100);
    expect(round().phase).toBe('asking');
    expect(round().card.word).not.toBe(word);
  });

  it('without a clock the correction stays until the learner goes on', async () => {
    await open();
    await press(en.marathon.startUntimed);
    await answer(false);
    await wait(60_000);
    expect(round().phase).toBe('correcting');
    await press(en.common.next);
    expect(round().phase).toBe('asking');
  });

  it('leaving the app stops the clock, hides the card and goes on when the learner says so', async () => {
    await open();
    await press(en.marathon.start);
    await wait(3000);
    const { word } = round().card;
    await act(async () => { setAppState('background'); });
    expect(texts()).toEqual(expect.arrayContaining([en.marathon.paused, en.marathon.pausedMessage]));
    expect(texts()).not.toContain(word.wordKu);
    await wait(10_000);
    await act(async () => { setAppState('active'); });
    expect(round()).toMatchObject({ phase: 'paused', left: START_SECONDS - 3 });
    await press(en.marathon.resume);
    expect(round()).toMatchObject({ phase: 'asking', left: START_SECONDS - 3 });
    expect(round().card.word).not.toBe(word);
  });
});

describe('the end of a round', () => {
  it('announces a new record and lists the missed words with their meanings', async () => {
    addWords(kmr.vocabulary.slice(0, 15));
    await open();
    await press(en.marathon.start);
    for (let i = 0; i < RAPID_FIRE_MIN_RIGHT; i++) await answer(true);
    const { word } = round().card;
    await answer(false);
    await wait(CORRECTION_MS);
    for (let i = 0; i < START_SECONDS; i++) await wait(1000);
    expect(texts()).toEqual(expect.arrayContaining([
      KMR_CHROME.timeUpTitle.text, en.marathon.timeUp, en.marathon.newRecord, en.marathon.counted,
      en.marathon.missedTitle, word.wordKu, vocabGloss(word, 'en'),
    ]));
    expect(store().rapidFireBest.kmr).toBe(RAPID_FIRE_MIN_RIGHT);
    expect(store().streakCount).toBe(1);
    expect(playSound).toHaveBeenCalledWith('success');
    await press(en.review.weakTitle);
    expect(nav.getCurrentRoute()).toMatchObject({ name: 'Flashcard', params: { mode: 'weak' } });
  });

  it('a missed word that is not in the deck yet joins it when it is practised', async () => {
    await open();
    await press(en.marathon.start);
    const { word } = round().card;
    await answer(false);
    await press(en.common.close);
    expect(store().vocabMastery).toEqual({});
    await press(en.review.weakTitle);
    expect(Object.keys(store().vocabMastery)).toEqual([word.id]);
    expect(nav.getCurrentRoute()).toMatchObject({ name: 'Flashcard', params: { mode: 'review' } });
    expect(store().getDueVocabIds()).toEqual([word.id]);
  });

  it('stops offering the missed words once they are known again', async () => {
    addWords(kmr.vocabulary.slice(0, 15));
    await open();
    await press(en.marathon.start);
    const { word } = round().card;
    await answer(false);
    await press(en.common.close);
    expect(buttons(en.review.weakTitle)).not.toHaveLength(0);
    await act(async () => { store().updateVocabMastery(word.id, false); });
    expect(buttons(en.review.weakTitle)).not.toHaveLength(0);
    await act(async () => { store().updateVocabMastery(word.id, true); });
    expect(texts()).toContain(word.wordKu);
    expect(buttons(en.review.weakTitle)).toHaveLength(0);
  });

  it('a new word that was added but not practised yet is still offered', async () => {
    await open();
    await press(en.marathon.start);
    const { word } = round().card;
    await answer(false);
    await press(en.common.close);
    await press(en.review.weakTitle);
    await act(async () => { nav.goBack(); });
    expect(buttons(en.review.weakTitle)).not.toHaveLength(0);
    await act(async () => { store().updateVocabMastery(word.id, true); });
    expect(buttons(en.review.weakTitle)).toHaveLength(0);
  });

  it('makes way for what a tapped reminder opens, with the round saved', async () => {
    await open();
    await press(en.marathon.start);
    for (let i = 0; i < 6; i++) await answer(true);
    await act(async () => { nav.dispatch(CommonActions.reset({ index: 1, routes: [{ name: 'Home' }, { name: 'Flashcard' }] })); });
    expect(nav.getCurrentRoute()?.name).toBe('Flashcard');
    expect(store()).toMatchObject({ rapidFireBest: { kmr: 6 }, maxComboEver: 6 });
  });

  it('regression: a score of 0 is not celebrated', async () => {
    await open();
    await press(en.marathon.start);
    for (let i = 0; i < START_SECONDS; i++) await wait(1000);
    expect(texts()).toEqual(expect.arrayContaining([en.marathon.timeUp, en.marathon.noPoints, en.marathon.notCounted(RAPID_FIRE_MIN_RIGHT)]));
    expect(texts()).not.toContain(en.marathon.newRecord);
    expect(playSound).not.toHaveBeenCalledWith('success');
  });

  it('closing mid-round saves it and shows the result; the taught "time is up" is not claimed', async () => {
    await open();
    await press(en.marathon.start);
    await answer(true);
    await answer(true);
    await press(en.common.close);
    expect(nav.getCurrentRoute()?.name).toBe('RapidFire');
    expect(texts()).toContain(en.marathon.roundLeft);
    expect(texts()).not.toContain(KMR_CHROME.timeUpTitle.text);
    expect(store().rapidFireBest.kmr).toBe(2);
    await press(en.common.close);
    expect(nav.getCurrentRoute()?.name).toBe('Home');
  });

  it('regression: a round whose screen disappears is saved, once', async () => {
    await open();
    await press(en.marathon.start);
    for (let i = 0; i < 6; i++) await answer(true);
    await act(async () => { r.unmount(); });
    expect(store()).toMatchObject({ rapidFireBest: { kmr: 6 }, maxComboEver: 6, streakCount: 1 });
  });

  it('closes at once when no card was answered', async () => {
    await open();
    await press(en.marathon.start);
    await press(en.common.close);
    expect(nav.getCurrentRoute()?.name).toBe('Home');
    expect(store().streakCount).toBe(0);
  });

  it('a round without a clock ends after its cards, and another one starts the same way', async () => {
    await open();
    await press(en.marathon.startUntimed);
    for (let i = 0; i < UNTIMED_CARDS; i++) await answer(true);
    expect(texts()).toEqual(expect.arrayContaining([en.marathon.roundDone, String(UNTIMED_CARDS)]));
    await press(en.marathon.tryAgain);
    expect(round()).toMatchObject({ timed: false, asked: 0, right: 0 });
  });
});

describe('at large text sizes', () => {
  const styleOf = (n: Node) => StyleSheet.flatten(n.props.style);
  /** Everything on screen that holds all of these texts, from the outside in. */
  const rowsWith = (...labels: string[]) => r.root.findAll((n) => typeof n.type === 'string'
    && labels.every((label) => n.findAll((x) => x.type === Text && textOf(x) === label).length > 0));
  const answerRow = () => {
    const rows = rowsWith(en.marathon.swipeWrong.replace(' ', '\u00a0'), en.marathon.swipeCorrect.replace(' ', '\u00a0'));
    return styleOf(rows[rows.length - 1]);
  };
  const play = async (right: number) => {
    await open();
    await press(en.marathon.start);
    for (let i = 0; i < right; i++) await answer(true);
  };

  it('regression: a combo takes no row of its own, and the answers go under one another', async () => {
    screen(320, 568, 2);
    await play(3);
    // Next to the score it stands in, not beside the boxes of the row.
    const holders = rowsWith(en.marathon.score, en.marathon.combo(3)).filter((n) => !n.findAll((x) => x.type === Text && textOf(x) === en.marathon.time).length);
    expect(holders.length).toBeGreaterThan(0);
    expect(r.root.findAll((n) => n.props.accessibilityLabel === `${en.marathon.yourScore}: 3. ${en.marathon.combo(3)}`).length).toBeGreaterThan(0);
    expect(answerRow().flexDirection).toBe('column');
  });

  it('at the normal size the combo is a chip and the answers stay side by side', async () => {
    await play(3);
    expect(texts()).toContain(en.marathon.combo(3));
    expect(r.root.findAll((n) => n.props.accessibilityLabel === `${en.marathon.yourScore}: 3`).length).toBeGreaterThan(0);
    expect(answerRow().flexDirection).toBe('row');
  });

  it('after a mistake the pair comes first: the verdict above it is left out', async () => {
    screen(320, 568, 2);
    await play(0);
    const { word } = round().card;
    await answer(false);
    expect(texts()).toEqual(expect.arrayContaining([en.marathon.rightPair, word.wordKu, vocabGloss(word, 'en')]));
    expect(texts()).not.toContain(en.feedback.wrong);
    expect(spoken[spoken.length - 1]).toContain(en.feedback.wrong);
  });
});

it('no colour of the light theme is left in the dark one', async () => {
  const shades = () => {
    const found = new Set<string>();
    JSON.stringify(r.root.findAll((n) => typeof n.type === 'string').map((n) => n.props.style), (_, value) => {
      if (typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)) found.add(value.toUpperCase());
      return value;
    });
    return found;
  };
  const values = (c: object): string[] => Object.values(c).flatMap((v) => (typeof v === 'string' ? [v.toUpperCase()] : typeof v === 'object' && v ? values(v) : []));
  const dark = new Set(values(darkColors));
  await open('en', 'dark');
  const seen = [...shades()];
  await press(en.marathon.start);
  seen.push(...shades());
  await answer(false);
  seen.push(...shades());
  await press(en.common.close);
  seen.push(...shades());
  expect(seen.filter((shade) => !dark.has(shade))).toEqual([]);
});
