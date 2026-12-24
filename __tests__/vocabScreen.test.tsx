/** Words tab: search, filters, theme progress, and what the detail sheet shows and does. */
import React from 'react';
import { AccessibilityInfo, Dimensions, FlatList, KeyboardAvoidingView, Linking, Modal, ScrollView, Text, TextInput } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeContext } from '../src/theme/themeContext';
import { lightColors } from '../src/theme';
import { LanguageProvider } from '../src/i18n/LanguageProvider';
import { STRINGS } from '../src/i18n/strings';
import { themeLabel, vocabGloss } from '../src/i18n/content';
import { Lang } from '../src/i18n/types';
import { SPEAKERS, sourceUrl } from '../src/data/recordings';
import { VocabWord } from '../src/data/types';
import { getTrack } from '../src/data/tracks';
import { useProgressStore } from '../src/stores/progressStore';
import { playWord } from '../src/utils/sounds';
import ModalBackdrop from '../src/components/ui/ModalBackdrop';
import ListenButton from '../src/components/vocab/ListenButton';
import VocabScreen from '../src/screens/VocabScreen';

let mockRowRenders = 0;
jest.mock('react-native-reanimated', () => jest.requireActual('react-native-reanimated/mock'));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: jest.requireActual('react-native').View }));
jest.mock('../src/utils/haptics', () => ({
  haptics: { light: jest.fn(), medium: jest.fn(), selection: jest.fn(), success: jest.fn(), error: jest.fn() },
}));
jest.mock('../src/utils/sounds', () => ({ playSound: jest.fn(), playWord: jest.fn(), stopWord: jest.fn() }));
// Every asset is the number 1 here; its name tells one recording from another.
jest.mock('../src/utils/wordAudioFiles', () => ({ WORD_AUDIO: new Proxy({}, { get: (_, clip) => clip }) }));
// Called once for every time a row draws itself.
jest.mock('../src/components/vocab/stage', () => {
  const actual = jest.requireActual('../src/components/vocab/stage');
  return { ...actual, stageColor: (...args: unknown[]) => { mockRowRenders += 1; return actual.stageColor(...args); } };
});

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
const ckb = getTrack('ckb').content;
const Stack = createNativeStackNavigator();
const nav = createNavigationContainerRef<any>();
const Nothing = () => null;
const store = () => useProgressStore.getState();
const theme = { colors: lightColors, scheme: 'light' as const, mode: 'light' as const, setMode: () => {}, hydrated: true };
const metrics = { frame: { x: 0, y: 0, width: 360, height: 640 }, insets: { top: 24, bottom: 48, left: 0, right: 0 } };

let r: Rendered;
let spoken: string[];

async function open(lang: Lang = 'en') {
  await AsyncStorage.setItem('@ferbun_lang', lang);
  await act(async () => {
    r = create(
      <SafeAreaProvider initialMetrics={metrics}>
        <ThemeContext.Provider value={theme}>
          <LanguageProvider>
            <NavigationContainer ref={nav}>
              <Stack.Navigator>
                <Stack.Screen name="Vocab" component={VocabScreen} />
                <Stack.Screen name="Flashcard" component={Nothing} />
                <Stack.Screen name="RapidFire" component={Nothing} />
              </Stack.Navigator>
            </NavigationContainer>
          </LanguageProvider>
        </ThemeContext.Provider>
      </SafeAreaProvider>,
    );
  });
}

const all = (type: unknown) => r.root.findAll((n) => n.type === type);
const texts = () => all(Text).map((n) => [n.props.children].flat(Infinity).filter((x) => x != null && x !== false).join(''));
const starting = (start: string) =>
  r.root.findAll((n) => typeof n.props.onPress === 'function' && !!(n.props.accessibilityLabel ?? n.props.label)?.startsWith(start));
const press = async (start: string) => {
  const [button] = starting(start);
  if (!button) throw new Error(`No button "${start}"`);
  await act(async () => { button.props.onPress(); });
};
const search = async (text: string) => { await act(async () => { all(TextInput)[0].props.onChangeText(text); }); };
const results = (): VocabWord[] => all(FlatList)[0].props.data;
const byKu = (ku: string) => kmr.vocabulary.find((w) => w.wordKu === ku)!;
const setLevels = (levels: Record<string, number>) => useProgressStore.setState({
  vocabMastery: Object.fromEntries(Object.entries(levels).map(([vocabId, masteryLevel]) =>
    [vocabId, { vocabId, masteryLevel, nextReviewAt: new Date(Date.now() + 86_400_000).toISOString() }])),
});

beforeEach(async () => {
  await AsyncStorage.clear();
  await store().resetProgress();
  store().setActiveTrack('kmr');
  spoken = [];
  jest.spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions').mockImplementation((text) => { spoken.push(text); });
});
afterEach(async () => {
  await act(async () => { r?.unmount(); });
  jest.restoreAllMocks();
});

describe('search', () => {
  it('finds a word without its Kurdish letters and by its meaning, best match first', async () => {
    await open('tr');
    await search('hesp');
    expect(results()[0]).toBe(byKu('hesp'));
    await search('cun');
    expect(results()).toContain(byKu('çûn'));
    await search(vocabGloss(byKu('hesp'), 'tr'));
    expect(results()).toContain(byKu('hesp'));
  });

  it('says when nothing was found, and clearing it brings the themes back', async () => {
    await open();
    await search('zzzz');
    expect(texts()).toContain(en.vocab.noResults);
    await press(en.vocab.clearSearchA11y);
    expect(all(FlatList)).toHaveLength(0);
    expect(starting(kmr.vocabThemes[0].labelKu).length).toBeGreaterThan(0);
  });

  it('a result can be tapped while the keyboard is up, and the list ends above it', async () => {
    await open();
    await search('hesp');
    all(ScrollView).forEach((n) => expect(n.props.keyboardShouldPersistTaps).toBe('handled'));
    expect(all(KeyboardAvoidingView)[0].props.behavior).toBe('padding');
  });

  it('has a name a screen reader can say', async () => {
    await open();
    expect(all(TextInput)[0].props.accessibilityLabel).toBe(en.vocab.searchPlaceholder);
  });
});

describe('filters', () => {
  it('list the words of a stage, with the stage in words on every row', async () => {
    const [a, b, c] = kmr.vocabulary;
    setLevels({ [a.id]: 1, [b.id]: 3, [c.id]: 5 });
    await open();
    await press(`${en.vocab.filterFamiliar}, ${en.vocab.wordCount(1)}`);
    expect(results()).toEqual([b]);
    expect(starting(`${b.wordKu}, ${vocabGloss(b, 'en')}. ${en.vocab.filterFamiliar}`).length).toBeGreaterThan(0);
    const [chip] = starting(`${en.vocab.filterFamiliar}, `);
    expect(chip.props.accessibilityState).toEqual({ selected: true });
  });

  it('an empty stage says what it is for instead of "nothing found"', async () => {
    await open('tr');
    await press(`${tr.vocab.filterMastered}, `);
    expect(texts()).toContain(tr.vocab.filterEmpty.mastered);
    expect(texts()).not.toContain(tr.vocab.noResults);
  });

  it('opening a word does not redraw the rows', async () => {
    await open();
    await press(`${en.vocab.filterNotStudied}, `);
    const drawn = mockRowRenders;
    const word = results()[0];
    await press(`${word.wordKu}, `);
    // The sheet draws one stage of its own.
    expect(mockRowRenders - drawn).toBeLessThanOrEqual(1);
  });
});

describe('a theme', () => {
  it('shows how many of its words were started and opens its cards', async () => {
    const [first] = kmr.vocabThemes;
    const words = kmr.getVocabByTheme(first.id);
    setLevels({ [words[0].id]: 1, [words[1].id]: 4 });
    await open();
    expect(texts()).toContain(en.vocab.themeProgress(2, words.length));
    await press(`${first.labelKu}, ${themeLabel(first, 'en')}. ${en.vocab.themeProgress(2, words.length)}`);
    expect(nav.getCurrentRoute()).toMatchObject({ name: 'Flashcard', params: { theme: first.id } });
  });
});

describe('the sheet of a word', () => {
  const openWord = async (word: VocabWord) => {
    await search(word.wordKu);
    await press(`${word.wordKu}, ${vocabGloss(word, 'en')}.`);
  };

  it('adds the word to the deck once, says so, and keeps clear of the system bar', async () => {
    const word = byKu('hesp');
    await open();
    await openWord(word);
    expect(all(Modal)[0].props.visible).toBe(true);
    await press(en.story.addWord);
    expect(store().vocabMastery[word.id]).toBeDefined();
    expect(store().totalXp).toBe(0);
    expect(spoken).toContain(en.story.wordAdded);
    expect(starting(en.story.addWord)).toHaveLength(0);

    const [sheet] = r.root.findAll((n) => n.props.accessibilityViewIsModal === true);
    const style = Object.assign({}, ...[sheet.props.style].flat(Infinity));
    expect(style.paddingBottom).toBeGreaterThanOrEqual(metrics.insets.bottom);
    expect(style.maxHeight).toBeLessThanOrEqual(Dimensions.get('window').height - metrics.insets.top);
  });

  it('with large text on a narrow phone the word stays in one piece, and the buttons have the width to themselves', async () => {
    jest.spyOn(jest.requireActual('react-native'), 'useWindowDimensions').mockReturnValue({ width: 320, height: 568, fontScale: 2, scale: 2 });
    const word = byKu('xwendekar');
    await open();
    await openWord(word);
    const [sheet] = r.root.findAll((n) => n.props.accessibilityViewIsModal === true);
    const [title] = sheet.findAll((n) => n.type === Text && n.props.children === word.wordKu);
    // 5.28 em wide in the iPhone's font; the sheet leaves 272 of the 320 points.
    expect(Object.assign({}, ...[title.props.style].flat(Infinity)).fontSize * 2 * 5.28).toBeLessThanOrEqual(272);
    const labelled = sheet.findAll((n) => [en.vocab.practiceWord, en.story.addWord].includes(n.props.label));
    expect(labelled).toHaveLength(2);
    labelled.forEach((button) => expect(button.props.icon).toBeUndefined());
  });

  it('opens the cards at this word, and is closed by then', async () => {
    const word = byKu('hesp');
    await open();
    await openWord(word);
    await press(en.vocab.practiceWord);
    expect(nav.getCurrentRoute()).toMatchObject({ name: 'Flashcard', params: { theme: word.theme, vocabId: word.id } });
    expect(all(Modal)[0].props.visible).toBe(false);
  });

  it('closes by the backdrop, which is no obstacle for a screen reader', async () => {
    await open();
    await openWord(byKu('hesp'));
    await act(async () => { all(ModalBackdrop)[0].props.onPress(); });
    expect(all(Modal)[0].props.visible).toBe(false);
  });

  it('reads the word aloud, and says who reads it with a link to the recording', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
    const word = byKu('hesp');
    const recording = kmr.getRecording(word.id)!;
    const { name, licence } = SPEAKERS[recording.speaker];
    await open();
    await openWord(word);
    await press(en.vocab.listen('hesp'));
    expect(playWord).toHaveBeenCalledWith(recording.clip);
    await press(en.vocab.readBy(name, licence));
    expect(openURL).toHaveBeenCalledWith(sourceUrl(recording));
  });

  it('has no listen button for a word nobody has recorded', async () => {
    const word = kmr.vocabulary.find((w) => !kmr.getRecording(w.id))!;
    await open();
    await openWord(word);
    expect(all(ListenButton)[0].findAll((n) => typeof n.props.onPress === 'function')).toEqual([]);
    expect(texts().some((line) => /^Read by/.test(line))).toBe(false);
  });

  it('a Sorani word shows its Arabic-script form, and says when it is not confirmed', async () => {
    store().setActiveTrack('ckb');
    // Which words are unconfirmed changes as they are looked up, so this does not name one.
    jest.spyOn(ckb, 'isAwaitingReview').mockReturnValue(true);
    const word = ckb.vocabulary.find((w) => !!ckb.getArabicForm(w.id))!;
    await open();
    await openWord(word);
    expect(texts()).toEqual(expect.arrayContaining([en.vocab.arabicLabel, ckb.getArabicForm(word.id), en.vocab.awaitingReview]));
  });
});
