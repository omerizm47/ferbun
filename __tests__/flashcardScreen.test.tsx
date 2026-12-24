/** Flashcards: turning before rating, swipes and buttons, taking an answer back, long reviews, leaving early, what a card shows. */
import React from 'react';
import { AccessibilityInfo, ScrollView, StyleSheet, Text } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NavigationContainer, StackActions, createNavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PanGestureHandler, State } from 'react-native-gesture-handler';
import { ThemeContext } from '../src/theme/themeContext';
import { REVIEW_SESSION_SIZE, lightColors } from '../src/theme';
import { LanguageProvider } from '../src/i18n/LanguageProvider';
import { STRINGS } from '../src/i18n/strings';
import { vocabExample, vocabGloss } from '../src/i18n/content';
import { Lang } from '../src/i18n/types';
import { VocabMastery, VocabWord } from '../src/data/types';
import { getTrack } from '../src/data/tracks';
import { useProgressStore } from '../src/stores/progressStore';
import { useSettingsStore } from '../src/stores/settingsStore';
import { playSound, playWord, stopWord } from '../src/utils/sounds';
import CardFace from '../src/components/flashcards/CardFace';
import RatingSheet from '../src/components/flashcards/RatingSheet';
import { swipeDirection } from '../src/components/flashcards/SwipeCard';
import { dealDeck, rateCard, reviewWords, startSession } from '../src/components/flashcards/session';
import { fitWords, longestWord, pairLayout, unbroken } from '../src/components/flashcards/textFit';
import FlashcardScreen from '../src/screens/FlashcardScreen';

jest.mock('react-native-reanimated', () => jest.requireActual('react-native-reanimated/mock'));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('../src/utils/sounds', () => ({ playSound: jest.fn(), playWord: jest.fn(), stopWord: jest.fn() }));
// Every asset is the number 1 here; its name tells one recording from another.
jest.mock('../src/utils/wordAudioFiles', () => ({ WORD_AUDIO: new Proxy({}, { get: (_, clip) => clip }) }));
jest.mock('../src/utils/haptics', () => ({
  haptics: { light: jest.fn(), medium: jest.fn(), selection: jest.fn(), success: jest.fn(), error: jest.fn() },
}));

interface Node {
  props: Record<string, any>;
  type: unknown;
  parent: Node | null;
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
const ckb = getTrack('ckb').content;
const Stack = createNativeStackNavigator();
const nav = createNavigationContainerRef<any>();
const Nothing = () => null;
const store = () => useProgressStore.getState();
const theme = { colors: lightColors, scheme: 'light' as const, mode: 'light' as const, setMode: () => {}, hydrated: true };
const metrics = { frame: { x: 0, y: 0, width: 360, height: 640 }, insets: { top: 24, bottom: 48, left: 0, right: 0 } };

let r: Rendered;
let spoken: string[];
/** Milliseconds the clock is ahead of the real one: every press comes a second after the one before. */
let ahead: number;

const screen = (width: number, height: number, fontScale: number) =>
  jest.spyOn(jest.requireActual('react-native'), 'useWindowDimensions').mockReturnValue({ width, height, fontScale, scale: 2 });

async function open(params: object, lang: Lang = 'en') {
  await AsyncStorage.setItem('@ferbun_lang', lang);
  await act(async () => {
    r = create(
      <SafeAreaProvider initialMetrics={metrics}>
        <ThemeContext.Provider value={theme}>
          <LanguageProvider>
            <NavigationContainer ref={nav}>
              <Stack.Navigator>
                <Stack.Screen name="Home" component={Nothing} />
                <Stack.Screen name="Flashcard" component={FlashcardScreen} />
              </Stack.Navigator>
            </NavigationContainer>
          </LanguageProvider>
        </ThemeContext.Provider>
      </SafeAreaProvider>,
    );
  });
  await act(async () => { nav.navigate('Flashcard', params); });
}

const textOf = (n: Node) => [n.props.children].flat(Infinity).filter((x) => x != null && x !== false).join('');
const texts = (from: Node = r.root) => from.findAll((n) => n.type === Text).map(textOf);
/** Things to press with this label or, where they have none, this text in them. */
const buttons = (label: string) =>
  r.root.findAll((n) => typeof n.props.onPress === 'function' && n.type !== Text
    && (n.props.accessibilityLabel ? n.props.accessibilityLabel === label : n.props.label === label || texts(n).includes(label)));
const press = async (label: string, times = 1) => {
  const [button] = buttons(label);
  if (!button) throw new Error(`No button "${label}"`);
  ahead += 1000;
  await act(async () => { for (let i = 0; i < times; i++) button.props.onPress(); });
};
const swipe = async (translationX: number, velocityX = 0) => {
  const [handler] = r.root.findAll((n) => n.type === PanGestureHandler);
  await act(async () => { handler.props.onHandlerStateChange({ nativeEvent: { state: State.END, translationX, velocityX } }); });
};
/** The faces on screen: the next card underneath, then front and back of the current one. */
const faces = () => r.root.findAll((n) => n.type === CardFace);
const current = (): VocabWord => faces().find((n) => n.props.isAnswer)!.props.word;
const answerFace = () => faces().find((n) => n.props.isAnswer)!;
const askingFace = () => faces().find((n) => !n.props.isAnswer && n.props.word === current())!;
const answer = async (knows: boolean) => {
  await press(en.flashcard.showAnswer);
  await press(knows ? en.flashcard.iKnow : en.flashcard.stillLearning);
};

const past = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();
const record = (vocabId: string, masteryLevel: number, dueDaysAgo: number): VocabMastery =>
  ({ vocabId, masteryLevel, nextReviewAt: past(dueDaysAgo), lastReviewedAt: past(dueDaysAgo + 1) });
const setDeck = (records: VocabMastery[]) =>
  useProgressStore.setState({ vocabMastery: Object.fromEntries(records.map((m) => [m.vocabId, m])) });

beforeEach(async () => {
  await AsyncStorage.clear();
  await store().resetProgress();
  store().setActiveTrack('kmr');
  useSettingsStore.setState({ cardDirection: 'ku_to_tr_en' });
  spoken = [];
  ahead = 0;
  const realNow = Date.now;
  jest.spyOn(Date, 'now').mockImplementation(() => realNow() + ahead);
  // Without this the test window has twice the normal text size.
  screen(360, 640, 1);
  jest.spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions').mockImplementation((text) => { spoken.push(text); });
});
afterEach(async () => {
  await act(async () => { r?.unmount(); });
  jest.restoreAllMocks();
});

describe('the deck', () => {
  const source = { getVocabByTheme: kmr.getVocabByTheme, getVocabById: kmr.getVocabById };

  it('brings a missed card round again and never counts it as known', () => {
    const [a, b] = kmr.vocabulary;
    let session = startSession([a, b]);
    session = rateCard(session, false);
    expect(session.queue.map((w) => w.id)).toEqual([a.id, b.id, a.id]);
    session = rateCard(rateCard(session, true), true);
    expect(session).toMatchObject({ index: 3, known: [b.id], missed: [a.id] });
    // Rating past the end changes nothing.
    expect(rateCard(session, true)).toBe(session);
  });

  it('holds a whole theme in a changing order, new words before learning and mastered ones', () => {
    const words = kmr.getVocabByTheme('numbers');
    const orders = Array.from({ length: 6 }, () => dealDeck({ theme: 'numbers' }, source, {}).map((w) => w.id));
    orders.forEach((ids) => expect([...ids].sort()).toEqual(words.map((w) => w.id).sort()));
    expect(new Set(orders.map(String)).size).toBeGreaterThan(1);

    const [mastered, learning, due] = words;
    const deck = dealDeck({ theme: 'numbers' }, source, {
      [mastered.id]: record(mastered.id, 5, -30),
      [learning.id]: record(learning.id, 2, -3),
      [due.id]: record(due.id, 5, 1),
    });
    expect(deck.slice(-2)).toEqual([learning, mastered]);
  });

  it('caps a review, most overdue first, and leaves out what was just answered when it goes on', () => {
    const due = kmr.vocabulary.slice(0, REVIEW_SESSION_SIZE + 5);
    const mastery = Object.fromEntries(due.map((w, i) => [w.id, record(w.id, 1, i + 1)]));
    const deck = dealDeck({ mode: 'review' }, source, mastery);
    expect(deck).toHaveLength(REVIEW_SESSION_SIZE);
    expect(deck[0]).toBe(due[due.length - 1]);
    const seen = new Set(deck.map((w) => w.id));
    expect(reviewWords('review', source, mastery, seen).map((w) => w.id).sort()).toEqual(due.slice(0, 5).map((w) => w.id).sort());
  });

  it('deals the words missed just now before twenty older weak ones', () => {
    const now = Date.now();
    const old = kmr.vocabulary.slice(0, REVIEW_SESSION_SIZE + 5);
    const mastery = Object.fromEntries(old.map((w) => [w.id, { ...record(w.id, 0, 2), missedAt: past(2) }]));
    const [first, second] = kmr.vocabulary.slice(-2);
    mastery[first.id] = { ...record(first.id, 4, 0), missedAt: new Date(now - 60_000).toISOString() };
    mastery[second.id] = { ...record(second.id, 4, 0), missedAt: new Date(now).toISOString() };
    const deck = dealDeck({ mode: 'weak' }, source, mastery, undefined, now);
    expect(deck).toHaveLength(REVIEW_SESSION_SIZE);
    expect(deck.slice(0, 2).map((w) => w.id).sort()).toEqual([first.id, second.id].sort());
    expect(reviewWords('weak', source, mastery, undefined, now).slice(0, 2)).toEqual([second, first]);
    // A day later they queue by level like the others.
    expect(reviewWords('weak', source, mastery, undefined, now + 86_400_000).slice(-2)).toEqual(expect.arrayContaining([first, second]));
  });

  it('opens with the word that was asked for, in its theme', () => {
    const word = kmr.getVocabByTheme('animals')[3];
    const deck = dealDeck({ vocabId: word.id }, source, {});
    expect(deck[0]).toBe(word);
    expect(deck.map((w) => w.id).sort()).toEqual(kmr.getVocabByTheme('animals').map((w) => w.id).sort());
  });
});

describe('a swipe', () => {
  it('counts when it is long, or short and fast, and not when it is flicked back', () => {
    expect(swipeDirection(130, 0)).toBe('right');
    expect(swipeDirection(-130, 0)).toBe('left');
    expect(swipeDirection(60, 1200)).toBe('right');
    expect(swipeDirection(60, 100)).toBeNull();
    expect(swipeDirection(60, -1200)).toBeNull();
    expect(swipeDirection(10, 3000)).toBeNull();
  });
});

describe('rating a card', () => {
  it('has to be turned first: there are no rating buttons, and a swipe turns it instead', async () => {
    await open({ theme: 'numbers' });
    const first = current();
    expect(buttons(en.flashcard.iKnow)).toHaveLength(0);
    await swipe(200);
    expect(store().vocabMastery).toEqual({});
    expect(current()).toBe(first);
    expect(buttons(en.flashcard.iKnow).length).toBeGreaterThan(0);
    await swipe(200);
    expect(store().vocabMastery[first.id]).toBeDefined();
    expect(current()).not.toBe(first);
  });

  it('can be done with the buttons alone, once per card', async () => {
    await open({ theme: 'numbers' });
    const first = current();
    await press(en.flashcard.showAnswer);
    await press(en.flashcard.iKnow, 2);
    expect(Object.keys(store().vocabMastery)).toEqual([first.id]);
    expect(texts()).toContain(`2 / ${kmr.getVocabByTheme('numbers').length}`);
  });

  it('regression: a double tap on "Show answer" does not rate the card, and one on a rating does not turn the next', async () => {
    await open({ theme: 'numbers' });
    const first = current();
    const tapAgain = async (label: string, after: number) => {
      ahead += after;
      await act(async () => { buttons(label)[0].props.onPress(); });
    };
    await press(en.flashcard.showAnswer);
    await tapAgain(en.flashcard.stillLearning, 150);
    expect(store().vocabMastery).toEqual({});
    expect(current()).toBe(first);

    await press(en.flashcard.iKnow);
    expect(current()).not.toBe(first);
    await tapAgain(en.flashcard.showAnswer, 150);
    expect(buttons(en.flashcard.iKnow)).toHaveLength(0);
    await tapAgain(en.flashcard.showAnswer, 400);
    expect(buttons(en.flashcard.iKnow).length).toBeGreaterThan(0);
  });

  it('stays possible after the card was turned back', async () => {
    await open({ theme: 'numbers' });
    const turn = () => r.root.findAll((n) => n.props.accessibilityHint === en.flashcard.flipHint && typeof n.props.onPress === 'function')[0].props.onPress;
    await act(async () => { turn()(); });
    await act(async () => { turn()(); });
    expect(buttons(en.flashcard.iKnow).length).toBeGreaterThan(0);
  });

  it('can be taken back, and the card is there again with its answer', async () => {
    await open({ theme: 'numbers' });
    const first = current();
    expect(buttons(en.flashcard.undoA11y)).toHaveLength(0);
    await answer(false);
    expect(store().vocabMastery[first.id]).toBeDefined();
    await press(en.flashcard.undoA11y);
    expect(store().vocabMastery).toEqual({});
    expect(current()).toBe(first);
    expect(spoken).toContain(en.flashcard.undoneA11y(first.wordKu));
    // One step only, and the card can be rated again without turning it.
    expect(buttons(en.flashcard.undoA11y)).toHaveLength(0);
    await press(en.flashcard.iKnow);
    expect(store().vocabMastery[first.id].masteryLevel).toBeGreaterThan(0);
  });
});

describe('the end of a session', () => {
  it('shows what was reviewed, and offers the rest of a long review', async () => {
    const due = kmr.vocabulary.slice(0, REVIEW_SESSION_SIZE + 3);
    setDeck(due.map((w, i) => record(w.id, 1, i + 1)));
    await open({ mode: 'review' });
    for (let i = 0; i < REVIEW_SESSION_SIZE; i++) await answer(true);
    expect(texts()).toEqual(expect.arrayContaining([en.flashcard.reviewed(REVIEW_SESSION_SIZE), en.flashcard.moreDue(3)]));
    await press(en.common.continue);
    expect(texts()).toContain('1 / 3');
    for (let i = 0; i < 3; i++) await answer(true);
    expect(texts()).toContain(en.flashcard.reviewed(3));
    expect(buttons(en.common.continue)).toHaveLength(0);
    await press(en.common.done);
    expect(nav.getCurrentRoute()?.name).toBe('Home');
    // Twenty-three cards are more than a busy machine gets through in the usual five seconds.
  }, 30_000);

  it('does not offer a missed word again as if it were waiting', async () => {
    const [word] = kmr.vocabulary;
    useProgressStore.setState({ vocabMastery: { [word.id]: { ...record(word.id, 1, 1), missedAt: past(1) } } });
    await open({ mode: 'weak' });
    await answer(false);
    await answer(false);
    await press(en.common.close);
    expect(texts()).toContain(en.flashcard.reviewed(1));
    expect(buttons(en.common.continue)).toHaveLength(0);
  });

  it('closing halfway shows what was earned before it closes', async () => {
    const due = kmr.vocabulary.slice(0, 4);
    setDeck(due.map((w, i) => record(w.id, 1, i + 1)));
    await open({ mode: 'review' });
    await answer(true);
    const xp = store().totalXp;
    expect(xp).toBeGreaterThan(0);
    await press(en.common.close);
    expect(nav.getCurrentRoute()?.name).toBe('Flashcard');
    expect(texts()).toEqual(expect.arrayContaining([en.flashcard.reviewed(1), `+${xp}`, en.flashcard.moreDue(3)]));
    expect(store().totalXp).toBe(xp);
    await press(en.common.done);
    expect(nav.getCurrentRoute()?.name).toBe('Home');
  });

  it('closes at once when nothing was answered', async () => {
    await open({ theme: 'numbers' });
    await press(en.common.close);
    expect(nav.getCurrentRoute()?.name).toBe('Home');
  });

  it('makes way for the word of a tapped reminder, with the answers saved', async () => {
    const [due] = kmr.vocabulary;
    setDeck([record(due.id, 1, 1), record(kmr.vocabulary[1].id, 1, 1)]);
    await open({ mode: 'review' });
    await answer(true);
    const xp = store().totalXp;
    const word = kmr.getVocabByTheme('animals')[3];
    await act(async () => { nav.dispatch(StackActions.replace('Flashcard', { theme: word.theme, vocabId: word.id })); });
    expect(nav.getCurrentRoute()).toMatchObject({ name: 'Flashcard', params: { vocabId: word.id } });
    expect(current()).toBe(word);
    expect(store().totalXp).toBe(xp);
    // The new deck is a session of its own, and can still be closed halfway.
    await answer(true);
    await press(en.common.close);
    expect(texts()).toContain(en.flashcard.reviewed(1));
  });

  it('an empty review says so, and its button stays below what scrolls', async () => {
    await open({ mode: 'review' });
    expect(texts()).toContain(en.review.emptyTitle);
    const [scroll] = r.root.findAll((n) => n.type === ScrollView);
    expect(texts(scroll)).toContain(en.review.emptyMessage);
    expect(texts(scroll)).not.toContain(en.common.goBack);
    await press(en.common.goBack);
    expect(nav.getCurrentRoute()?.name).toBe('Home');
  });
});

describe('what a card shows', () => {
  const findWord = (words: VocabWord[], test: (w: VocabWord) => boolean) => words.find(test)!;

  it('the answer carries gender, part of speech and the example with its translation', async () => {
    const word = findWord(kmr.vocabulary, (w) => w.gender === 'f' && !!w.exampleKu && !!vocabExample(w, 'tr'));
    await open({ vocabId: word.id }, 'tr');
    const shown = texts(answerFace());
    expect(shown).toEqual(expect.arrayContaining([word.wordKu, vocabGloss(word, 'tr'), 'isim', word.exampleKu, vocabExample(word, 'tr')]));
    expect(shown.some((line) => line.endsWith(tr.flashcard.feminine))).toBe(true);
  });

  it('a noun of both genders names both', async () => {
    const word = findWord(kmr.vocabulary, (w) => w.gender === 'm/f');
    await open({ vocabId: word.id });
    expect(texts(answerFace()).some((line) => line.endsWith(`${en.flashcard.masculine} / ${en.flashcard.feminine}`))).toBe(true);
  });

  it('other words with the same meaning are named, on the asking side too when it asks with the meaning', async () => {
    useSettingsStore.setState({ cardDirection: 'tr_en_to_ku' });
    const word = findWord(kmr.vocabulary, (w) => w.wordKu === 'heval');
    await open({ vocabId: word.id });
    faces().filter((n) => n.props.word === word).forEach((face) => {
      expect(texts(face).some((line) => line.startsWith(en.flashcard.also('')) && line.includes('dost'))).toBe(true);
    });
  });

  it('regression: a noun is not said to mean the same as a verb or as another sense of its translation', async () => {
    const also = async (track: 'kmr' | 'ckb', wordKu: string) => {
      await act(async () => { r?.unmount(); });
      store().setActiveTrack(track);
      const word = findWord(getTrack(track).content.vocabulary, (w) => w.wordKu === wordKu);
      await open({ vocabId: word.id }, 'tr');
      return texts(answerFace()).find((line) => line.startsWith(tr.flashcard.also('')));
    };
    // Both "yemek": to eat, and food.
    expect(await also('ckb', 'xwardin')).toBeUndefined();
    expect(await also('ckb', 'xorak')).not.toContain('xwardin');
    // Both "yer": a place, and the ground.
    expect(await also('kmr', 'cih')).toBeUndefined();
    expect(await also('kmr', 'kûçik')).toBe(tr.flashcard.also('se'));
  });

  it.each([['kmr', kmr], ['ckb', ckb]] as const)('regression: %s words spelled alike do not ask with the same card', async (track, { vocabulary }) => {
    store().setActiveTrack(track);
    const alike = vocabulary.filter((w) => vocabulary.some((o) => o !== w && o.wordKu === w.wordKu));
    const fronts: string[] = [];
    for (const word of alike) {
      await act(async () => { r?.unmount(); });
      await open({ vocabId: word.id });
      expect(current()).toBe(word);
      fronts.push(texts(askingFace()).join(' / '));
    }
    expect(alike.length).toBeGreaterThan(track === 'kmr' ? 1 : -1);
    expect(new Set(fronts).size).toBe(fronts.length);
  });

  it('names the part of speech once on the answer, also where it tells two words apart', async () => {
    const word = findWord(kmr.vocabulary, (w) => w.wordKu === 'ku' && w.partOfSpeech === 'pron');
    await open({ vocabId: word.id }, 'tr');
    expect(texts(askingFace())).toContain('zamir');
    expect(texts(answerFace()).filter((line) => line === 'zamir')).toHaveLength(1);
  });

  it('reads the Kurdish word aloud from either face when that is what is asked', async () => {
    const word = findWord(kmr.vocabulary, (w) => w.wordKu === 'roj');
    jest.mocked(playWord).mockClear();
    await open({ vocabId: word.id });
    await press(en.vocab.listen('roj'));
    await press(en.flashcard.showAnswer);
    await press(en.vocab.listen('roj'));
    expect(jest.mocked(playWord).mock.calls).toEqual(Array(2).fill([kmr.getRecording(word.id)!.clip]));
    // Listening neither turns the card nor rates it.
    expect(current()).toBe(word);
    expect(buttons(en.flashcard.iKnow)).not.toHaveLength(0);
  });

  it('a word is not heard over the next card', async () => {
    const word = findWord(kmr.vocabulary, (w) => w.wordKu === 'roj');
    const { clip } = kmr.getRecording(word.id)!;
    await open({ vocabId: word.id });
    await press(en.flashcard.showAnswer);
    await press(en.vocab.listen('roj'));
    jest.mocked(stopWord).mockClear();
    jest.mocked(playSound).mockClear();
    await press(en.flashcard.stillLearning);
    expect(stopWord).toHaveBeenCalledWith(clip);
    // It is over before the sounds of the answer, which it would silence.
    expect(jest.mocked(stopWord).mock.invocationCallOrder[0]).toBeLessThan(jest.mocked(playSound).mock.invocationCallOrder[0]);
  });

  it('larger text begins below the listen button, and only where there is one', async () => {
    const topOf = (face: Node) => StyleSheet.flatten(face.findAll((n) => n.type === ScrollView)[0].props.contentContainerStyle).paddingTop;
    const [heard, silent] = ['roj', 'kolan'].map((ku) => findWord(kmr.vocabulary, (w) => w.wordKu === ku));
    screen(375, 667, 1.786);
    await open({ vocabId: heard.id });
    expect([topOf(askingFace()), topOf(answerFace())]).toEqual([64, 64]);
    screen(375, 667, 1);
    await open({ vocabId: heard.id });
    expect(topOf(answerFace())).toBeUndefined();
    screen(375, 667, 1.786);
    await open({ vocabId: silent.id });
    expect(topOf(answerFace())).toBeUndefined();
    useSettingsStore.setState({ cardDirection: 'tr_en_to_ku' });
    await open({ vocabId: heard.id });
    expect([topOf(askingFace()), topOf(answerFace())]).toEqual([undefined, 64]);
  });

  it('does not give the Kurdish word away by its sound before the answer is shown', async () => {
    useSettingsStore.setState({ cardDirection: 'tr_en_to_ku' });
    const word = findWord(kmr.vocabulary, (w) => w.wordKu === 'roj');
    await open({ vocabId: word.id });
    expect(buttons(en.vocab.listen('roj'))).toHaveLength(0);
    await press(en.flashcard.showAnswer);
    expect(buttons(en.vocab.listen('roj'))).not.toHaveLength(0);
  });

  it('a Sorani word has its Arabic-script form, and an unconfirmed one says that it is', async () => {
    store().setActiveTrack('ckb');
    // Which words are unconfirmed changes as they are looked up, so this does not name one.
    jest.spyOn(ckb, 'isAwaitingReview').mockReturnValue(true);
    const word = findWord(ckb.vocabulary, (w) => !!ckb.getArabicForm(w.id));
    await open({ vocabId: word.id });
    expect(texts(answerFace())).toEqual(expect.arrayContaining([ckb.getArabicForm(word.id), en.vocab.awaitingReview]));
  });

  it('is read out with its meaning when it is turned; the next card is not read ahead', async () => {
    await open({ theme: 'numbers' });
    const word = current();
    const card = () => r.root.findAll((n) => n.props.accessibilityHint === en.flashcard.flipHint)[0].props.accessibilityLabel;
    expect(card()).toContain(word.wordKu);
    expect(card()).not.toContain(vocabGloss(word, 'en'));
    await press(en.flashcard.showAnswer);
    expect(card()).toContain(`${word.wordKu}: ${vocabGloss(word, 'en')}`);
    expect(spoken[spoken.length - 1]).toBe(card());

    const next = faces().find((n) => n.props.word !== word)!;
    let hidden = false;
    for (let n: Node | null = next; n; n = n.parent) hidden ||= n.props.importantForAccessibility === 'no-hide-descendants' && n.props.accessibilityElementsHidden === true;
    expect(hidden).toBe(true);
  });

  it('every face can scroll', async () => {
    await open({ theme: 'numbers' });
    faces().forEach((face) => expect(face.findAll((n) => n.type === ScrollView)).toHaveLength(1));
  });
});

describe('at large text sizes', () => {
  const sheet = () => r.root.findAll((n) => n.type === RatingSheet)[0];
  /** The two ratings are next to each other, or one under the other. */
  const direction = () => {
    const rows = sheet().findAll((n) => typeof n.type === 'string' && [en, tr].every(({ flashcard: f }) =>
      !texts(n).includes(f.showAnswer)) && texts(n).length === 2);
    return StyleSheet.flatten(rows[rows.length - 1].props.style).flexDirection;
  };
  const swapToAnswer = async (lang: Lang) => {
    await open({ theme: 'nature' }, lang);
    await press(STRINGS[lang].flashcard.showAnswer);
  };

  it('the ratings go under one another, and the question and the tip make room for the card', async () => {
    screen(320, 568, 2);
    await swapToAnswer('tr');
    expect(direction()).toBe('column');
    expect(texts(sheet())).toEqual([tr.flashcard.stillLearning, tr.flashcard.iKnow]);
  });

  it('at the normal size they stay side by side, on a narrow phone too', async () => {
    screen(320, 568, 1);
    await swapToAnswer('tr');
    expect(direction()).toBe('row');
    expect(texts(sheet())).toContain(tr.flashcard.swipeHint);
  });

  it('the answer face starts with the answer', async () => {
    const word = kmr.vocabulary.find((w) => w.wordKu === 'çiya')!;
    await open({ vocabId: word.id }, 'tr');
    expect(texts(answerFace()).slice(1, 3)).toEqual([word.wordKu, vocabGloss(word, 'tr')]);
    await act(async () => { r.unmount(); });
    screen(320, 568, 2);
    await open({ vocabId: word.id }, 'tr');
    expect(texts(answerFace()).slice(0, 2)).toEqual([vocabGloss(word, 'tr'), word.wordKu]);
  });

  it('the word of a card is made small enough for its longest part', async () => {
    store().setActiveTrack('ckb');
    const word = ckb.vocabulary.find((w) => w.wordKu === 'çwarşemme')!;
    screen(320, 568, 1.3);
    await open({ vocabId: word.id });
    const shown = faces().flatMap((face) => face.findAll((n) => n.type === Text && textOf(n) === word.wordKu && !!n.props.maxFontSizeMultiplier));
    expect(shown.length).toBeGreaterThan(0);
    // 5.83 em wide in the iPhone's font; the card leaves 222 of the 320 points.
    shown.forEach((n) => expect(StyleSheet.flatten(n.props.style).fontSize! * 1.3 * 5.83).toBeLessThanOrEqual(222));
  });
});

describe('fitting text', () => {
  // Widths in em as the iPhone's font sets them at its heaviest weight used here.
  it.each([
    ['çwarşemme', 5.83], ['xwardinewe', 5.77], ['demerqopan', 6.05], ['teşekkürler', 5.44], ['newspaper', 5.32], ['ground', 3.42],
  ])('a word is never taken for narrower than it is: %s', (word, measured) => {
    expect(longestWord(word)).toBeGreaterThanOrEqual(measured);
    expect(longestWord(word)).toBeLessThan(measured * 1.15);
  });

  it('only shrinks what does not fit, and goes by the longest word', () => {
    expect(fitWords('av', 40, 222, 1.3)).toBe(40);
    expect(fitWords('roj baş e', 40, 222, 1.3)).toBe(40);
    expect(fitWords('demerqopan', 40, 222, 1.3)).toBeLessThan(40);
    expect(fitWords('', 40, 222, 1.3)).toBe(40);
  });

  it('two buttons give up their icons first, and then the row', () => {
    const labels = [tr.flashcard.stillLearning, tr.flashcard.iKnow];
    expect([1, 1.3, 2].map((scale) => pairLayout(labels, 14 * scale, 111, 36))).toEqual(['labels', 'stacked', 'stacked']);
    expect(pairLayout(labels, 14, 150, 36)).toBe('icons');
    expect(longestWord(unbroken('DOĞRU →'))).toBeGreaterThan(longestWord('DOĞRU →'));
  });
});
