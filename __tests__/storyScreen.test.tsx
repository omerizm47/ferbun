import React from 'react';
import { AccessibilityInfo, Alert, ScrollView, StyleSheet, Text } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CommonActions, NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeContext } from '../src/theme/themeContext';
import { lightColors } from '../src/theme';
import { LanguageProvider } from '../src/i18n/LanguageProvider';
import { STRINGS } from '../src/i18n/strings';
import { Lang } from '../src/i18n/types';
import { getStoryById, stories, storyText } from '../src/data/stories';
import { CKB_STORIES } from '../src/data/ckb/stories';
import { CKB_VOCABULARY } from '../src/data/ckb/vocabulary';
import { vocabulary } from '../src/data/vocabulary';
import { getTrack } from '../src/data/tracks';
import { useProgressStore } from '../src/stores/progressStore';
import { playWord } from '../src/utils/sounds';
import StoryScreen from '../src/screens/StoryScreen';
import { bare, vocabEntryFor } from '../src/components/story/storyWords';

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
  instance: any;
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
const Stack = createNativeStackNavigator();
const nav = createNavigationContainerRef<any>();
const Nothing = () => null;
const store = () => useProgressStore.getState();
const theme = { colors: lightColors, scheme: 'light' as const, mode: 'light' as const, setMode: () => {}, hydrated: true };
const metrics = { frame: { x: 0, y: 0, width: 360, height: 640 }, insets: { top: 24, bottom: 48, left: 0, right: 0 } };

let r: Rendered;
let spoken: string[];
let alert: jest.SpyInstance;

async function open(storyId: string, lang: Lang = 'en') {
  await AsyncStorage.setItem('@ferbun_lang', lang);
  await act(async () => {
    r = create(
      <SafeAreaProvider initialMetrics={metrics}>
        <ThemeContext.Provider value={theme}>
          <LanguageProvider>
            <NavigationContainer ref={nav}>
              <Stack.Navigator>
                <Stack.Screen name="List" component={Nothing} />
                <Stack.Screen name="Story" component={StoryScreen as React.ComponentType} />
              </Stack.Navigator>
            </NavigationContainer>
          </LanguageProvider>
        </ThemeContext.Provider>
      </SafeAreaProvider>,
    );
  });
  await act(async () => nav.navigate('Story', { storyId }));
}

const controls = (label: string | RegExp) =>
  r.root.findAll((n) =>
    typeof n.props.onPress === 'function' &&
    typeof n.props.accessibilityLabel === 'string' &&
    (typeof label === 'string' ? n.props.accessibilityLabel === label : label.test(n.props.accessibilityLabel)));
const has = (label: string | RegExp) => controls(label).length > 0;
const press = async (label: string | RegExp) => {
  const [control] = controls(label);
  if (!control) throw new Error(`No control labelled "${label}"`);
  await act(async () => control.props.onPress());
};

const plain = (children: unknown): string =>
  [children].flat(Infinity).map((x: any) => (x == null || typeof x === 'boolean' ? '' : x?.props ? plain(x.props.children) : String(x))).join('');
const texts = () => r.root.findAll((n) => n.type === Text).map((n) => plain(n.props.children));
const labels = () => r.root.findAll((n) => typeof n.props.accessibilityLabel === 'string').map((n) => n.props.accessibilityLabel);

/** The words of the text as controls, in reading order. One Pressable each, told by its hint. */
const words = (lang: Lang = 'en') =>
  r.root.findAll((n) => n.props.accessibilityHint === STRINGS[lang].story.wordHintA11y && typeof n.props.onPress === 'function')
    .filter((n, i, all) => i === 0 || n.props.onPress !== all[i - 1].props.onPress);
const highlighted = () => words().map((w, i) => (w.props.accessibilityState.selected ? i : -1)).filter((i) => i >= 0);
const tapWord = async (i: number, lang: Lang = 'en') => { await act(async () => words(lang)[i].props.onPress()); };

const back = async () => { await act(async () => { nav.goBack(); }); };
const route = () => nav.getCurrentRoute()?.name;

const answer = async (storyId: string, question: number, right: boolean) => {
  const q = getStoryById(storyId)!.comprehensionQuestions[question];
  await press(right ? q.correctAnswer : q.options.find((o) => o !== q.correctAnswer)!);
};

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
  await store().resetProgress();
  store().setActiveTrack('kmr');
  spoken = [];
  jest.spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions').mockImplementation((text) => { spoken.push(text); });
  alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
});
afterEach(async () => {
  await act(async () => { r?.unmount(); });
  jest.restoreAllMocks();
});

describe('reading', () => {
  it('makes every word a control that speaks its text, and every paragraph a heading that speaks it whole', async () => {
    await open('s3');
    const story = getStoryById('s3')!;
    expect(words().map((w) => w.props.accessibilityLabel)).toEqual(story.paragraphs.flat().map((w) => bare(w.ku)));
    expect(words().every((w) => w.props.accessibilityRole === 'button')).toBe(true);
    story.paragraphs.forEach((p, i) => {
      const [heading] = r.root.findAll((n) => n.props.accessibilityLabel === `Paragraph ${i + 1}. ${storyText(p)}`);
      expect(heading.props.accessibilityRole).toBe('header');
    });
  });

  it('opens the next word with one tap, highlights that one word, and says what it means', async () => {
    await open('s1');
    // Second paragraph: 'Bavê min mamoste ye. Ew her roj diçe dibistanê.'
    await tapWord(7);
    expect(highlighted()).toEqual([7]); // "min" stands five times in this story
    expect(spoken.pop()).toBe('min, my');
    await tapWord(10);
    expect(highlighted()).toEqual([10]);
    expect(spoken.pop()).toBe('Ew, He');
    expect(texts()).toContain('Ew her roj diçe dibistanê.');
    expect(texts()).toContain('He goes to school every day.');
  });

  it('shows a word without the quotation marks of its sentence', async () => {
    await open('s3');
    const i = getStoryById('s3')!.paragraphs.flat().findIndex((w) => w.ku === '"Rovî,');
    await tapWord(i);
    expect(texts()).toEqual(expect.arrayContaining(['Rovî', 'Fox', '“Fox, I am very hungry.”']));
    expect(spoken.pop()).toBe('Rovî, Fox');
  });

  it('puts the meaning below the text and not over it, and closes it by its button', async () => {
    await open('s1');
    await tapWord(0);
    const [panel] = r.root.findAll((n) => typeof n.props.onAccessibilityEscape === 'function');
    expect(StyleSheet.flatten(panel.props.style)).not.toHaveProperty('position');
    await press(en.common.close);
    expect(highlighted()).toEqual([]);
    expect(has(en.common.close)).toBe(false);
  });

  it('scrolls a word back into view when the panel takes its place', async () => {
    const scrollTo = jest.spyOn(ScrollView.prototype as any, 'scrollTo').mockImplementation(() => {});
    await open('s1');
    const [text] = r.root.findAll((n) => n.type === ScrollView);
    const lay = (n: Node, layout: { y: number; height: number }) =>
      act(async () => n.props.onLayout({ nativeEvent: { layout: { x: 0, width: 300, ...layout } } }));
    // Each box is measured from the one around it: paragraph, its row of words, the word.
    const last = words().length - 1;
    const boxes = (has: (style: Record<string, unknown>) => boolean) =>
      text.findAll((n) => n !== text && typeof n.props.onLayout === 'function' && has(StyleSheet.flatten(n.props.style) as Record<string, unknown>));
    await lay(boxes((st) => 'borderLeftColor' in st).pop()!, { y: 900, height: 140 });
    await lay(boxes((st) => st.flexWrap === 'wrap').pop()!, { y: 40, height: 88 });
    await lay(words()[last], { y: 44, height: 44 });
    await lay(text, { y: 0, height: 1100 });
    await tapWord(last);
    expect(scrollTo).not.toHaveBeenCalled();
    await lay(text, { y: 0, height: 400 });
    // 900 + 40 + 44 is its top; 44 further down is its bottom, which comes to stand 16 above the edge.
    expect(scrollTo).toHaveBeenLastCalledWith(expect.objectContaining({ y: 900 + 40 + 44 + 44 + 16 - 400 }));
  });

  it('shows the translation of one paragraph at a time, and speaks it', async () => {
    await open('s1', 'tr');
    const line = 'Babam öğretmendir. Her gün okula gider.';
    expect(texts()).not.toContain(line);
    await press(`${tr.story.showTranslation}. 2. paragraf`);
    expect(texts()).toContain(line);
    expect(spoken.pop()).toBe(line);
    expect(texts()).not.toContain('Annem ekmek yapar. Ekmeği çok güzeldir.');
    await press(`${tr.story.hideTranslation}. 2. paragraf`);
    expect(texts()).not.toContain(line);
  });
});

describe('listening', () => {
  const at = (storyId: string, ku: string) => getStoryById(storyId)!.paragraphs.flat().findIndex((w) => bare(w.ku) === ku);
  const kmr = getTrack('kmr').content;

  it('reads a word that stands in the text as the dictionary has it', async () => {
    await open('s1');
    await tapWord(at('s1', 'mamoste'));
    await press(en.vocab.listen('mamoste'));
    const word = vocabulary.find((w) => w.wordKu === 'mamoste')!;
    expect(playWord).toHaveBeenCalledWith(kmr.getRecording(word.id)!.clip);
  });

  it('has no button for another form of the word, which nobody has read', async () => {
    await open('s1');
    await tapWord(at('s1', 'dibistanê'));
    expect(labels().filter((label) => label.startsWith('Listen'))).toEqual([]);
  });
});

describe('add to my words', () => {
  const indexOf = (storyId: string, ku: string) => getStoryById(storyId)!.paragraphs.flat().findIndex((w) => w.ku === ku);

  it('puts the word into the deck, due now, and says it is there', async () => {
    await open('s1');
    await tapWord(indexOf('s1', 'mamoste'));
    await press(en.story.addWord);
    expect(store().getDueVocabIds()).toEqual(['v220']);
    expect(store().totalXp).toBe(0);
    expect(spoken.pop()).toBe(en.story.wordAdded);
    expect(has(en.story.addWord)).toBe(false);
    expect(texts()).toContain(en.story.wordAdded);

    await tapWord(0);
    await tapWord(indexOf('s1', 'mamoste'));
    expect(texts()).toContain(en.story.wordInDeck);
  });

  it('is not offered for a word it cannot place', async () => {
    await open('s1');
    await tapWord(indexOf('s1', 'Diyarbekirê'));
    expect(has(en.story.addWord)).toBe(false);
    expect(texts()).not.toContain(en.story.wordInDeck);
  });

  it('works on Sorani, with the dictionary form where the text has another', async () => {
    store().setActiveTrack('ckb');
    await open('ckb-s1');
    const i = CKB_STORIES[0].paragraphs.flat().findIndex((w) => bare(w.ku) === 'deçê');
    await tapWord(i);
    const goes = CKB_VOCABULARY.find((v) => v.wordKu === 'çûn')!;
    expect(texts()).toContain('çûn · to go · verb');
    await press(en.story.addWord);
    expect(store().getDueVocabIds()).toEqual([goes.id]);
  });
});

describe('matching a word to the vocabulary', () => {
  const entry = (storyId: string, ku: string) => {
    const story = getStoryById(storyId)!;
    return vocabEntryFor(story.paragraphs.flat().find((w) => w.ku === ku)!, story, vocabulary)?.id;
  };

  it('needs the spelling and the meaning', () => {
    expect(entry('s1', 'roj')).toBe('v151'); // "day", not v087 "sun"
    expect(entry('s4', 'roj')).toBe('v087');
    expect(entry('s3', 'ku')).toBeUndefined(); // "where", spelled like "that"
    expect(entry('s14', 'Evîn')).toBeUndefined(); // a name, spelled like "love"
    expect(entry('s12', 'ne.')).toBeUndefined(); // "are", spelled like "not"
    expect(entry('s1', 'malê')).toBeUndefined(); // an inflected form
  });

  it('never offers an entry the glosses contradict', () => {
    const wrong = stories.flatMap((story) => story.paragraphs.flat().flatMap((w) => {
      const found = vocabEntryFor(w, story, vocabulary);
      return found && found.wordKu.toLowerCase() !== bare(w.ku).toLowerCase() ? [`${story.id}: ${w.ku}`] : [];
    }));
    expect(wrong).toEqual([]);
  });

  it('takes every form a Sorani story declares, and no headword that is spelled like another', () => {
    CKB_STORIES.forEach((story) => story.paragraphs.flat().forEach((w) => {
      const declared = story.derivations.find((d) => d.form === bare(w.ku));
      const found = vocabEntryFor(w, story, CKB_VOCABULARY);
      if (declared) expect(found?.wordKu).toBe(declared.base);
      if (found) expect(CKB_VOCABULARY.filter((v) => v.wordKu === found.wordKu && v.wordEn === found.wordEn)).toHaveLength(1);
    }));
  });
});

describe('going back', () => {
  it('closes the open word first, then leaves', async () => {
    await open('s1');
    await tapWord(3);
    await back();
    expect(route()).toBe('Story');
    expect(highlighted()).toEqual([]);
    await back();
    expect(route()).toBe('List');
  });

  it('the arrow in the header leaves at once, open word or not', async () => {
    await open('s1');
    await tapWord(3);
    await press(en.common.goBack);
    expect(route()).toBe('List');
  });

  it('leads from the quiz to the text, without a question while nothing was answered', async () => {
    await open('s1');
    await press(/^Check your understanding/);
    expect(has(en.story.closeQuizA11y)).toBe(true);
    await back();
    expect(route()).toBe('Story');
    expect(has(en.story.closeQuizA11y)).toBe(false);
    expect(alert).not.toHaveBeenCalled();
    await back();
    expect(route()).toBe('List');
  });

  it('asks before it throws answers away, and stays until that is confirmed', async () => {
    await open('s1');
    await press(/^Check your understanding/);
    await answer('s1', 0, true);
    await back();
    expect(alert.mock.calls[0].slice(0, 2)).toEqual([en.story.quitQuizTitle, en.story.quitQuizMessage]);
    expect(has(en.story.closeQuizA11y)).toBe(true);
    const buttons = alert.mock.calls[0][2];
    await act(async () => buttons.find((b: any) => b.style === 'destructive').onPress());
    expect(has(en.story.closeQuizA11y)).toBe(false);
    expect(route()).toBe('Story');
    expect(store().streakCount).toBe(0);
  });

  // What a tapped reminder of the other variety does (see AppNavigator).
  it.each([
    ['an open word', () => tapWord(3)],
    ['the quiz', () => press(/^Check your understanding/)],
    ['an answered question', async () => {
      await press(/^Check your understanding/);
      await answer('s1', 0, true);
    }],
  ])('regression: %s does not hold on to a story whose variety was left', async (_, prepare) => {
    await open('s1');
    await prepare();
    await act(async () => {
      store().setActiveTrack('ckb');
      nav.dispatch(CommonActions.reset({ index: 0, routes: [{ name: 'List' }] }));
    });
    expect(route()).toBe('List');
    expect(texts()).not.toContain(en.story.notFoundTitle);
    expect(alert).not.toHaveBeenCalled();
  });
});

describe('the quiz', () => {
  const play = async (storyId: string, results: boolean[]) => {
    await press(/^Check your understanding|^Try again/);
    for (let i = 0; i < results.length; i++) {
      await answer(storyId, i, results[i]);
      await press(i === results.length - 1 ? en.story.seeResults : en.story.next);
    }
  };

  it('says the right answer after a wrong one', async () => {
    await open('s1');
    await press(/^Check your understanding/);
    const q = getStoryById('s1')!.comprehensionQuestions[0];
    expect(spoken.pop()).toBe(q.question);
    await answer('s1', 0, false);
    expect(spoken.pop()).toContain(en.feedback.answerA11y(q.correctAnswer));
    const box = texts();
    expect(box.filter((x) => x === q.correctAnswer)).toHaveLength(2); // the option and the sheet
  });

  it('scrolls, and gives its progress a value', async () => {
    await open('s1');
    await press(/^Check your understanding/);
    const q = getStoryById('s1')!.comprehensionQuestions[0];
    const scrolling = r.root.findAll((n) => n.type === ScrollView)
      .filter((n) => n.findAll((x) => x.props.accessibilityLabel === q.options[3]).length > 0);
    expect(scrolling).toHaveLength(1);
    const [bar] = r.root.findAll((n) => n.props.accessibilityRole === 'progressbar');
    expect(bar.props.accessibilityValue).toMatchObject({ now: 0, text: '1 / 3' });
  });

  it('counts one answer per question, however fast it is tapped', async () => {
    await open('s1');
    await press(/^Check your understanding/);
    const q = getStoryById('s1')!.comprehensionQuestions[0];
    const [right] = controls(q.correctAnswer);
    await act(async () => { right.props.onPress(); right.props.onPress(); });
    await press(en.story.next);
    await answer('s1', 1, false);
    await press(en.story.next);
    await answer('s1', 2, false);
    const [next] = controls(en.story.seeResults);
    await act(async () => { next.props.onPress(); next.props.onPress(); });
    expect(texts()).toContain(en.story.scoreResult(1, 3, 33));
  });

  it('marks the story read and pays once it is passed', async () => {
    await open('s1');
    await play('s1', [true, false, true]);
    expect(store().completedStories.s1).toBe(true);
    expect(texts()).toEqual(expect.arrayContaining([en.story.comprehensionComplete, `+15 ${en.lesson.xpLabel}`]));
  });

  it('starts over after a failed try, and going back from a result asks nothing', async () => {
    await open('s1');
    await play('s1', [false, false, true]);
    expect(store().completedStories.s1).toBeUndefined();
    expect(texts()).toContain(en.story.passNeeded(2, 3));
    await press(en.story.retryQuiz);
    expect(has(en.story.next)).toBe(false);
    expect(texts()).toContain('1 / 3');
    for (const i of [0, 1, 2]) {
      await answer('s1', i, true);
      await press(i === 2 ? en.story.seeResults : en.story.next);
    }
    expect(store().completedStories.s1).toBe(true);
    await back();
    expect(alert).not.toHaveBeenCalled();
    expect(route()).toBe('Story');
    expect(has(en.story.closeQuizA11y)).toBe(false);
  });

  it('keeps the best result, and says it beside a different one', async () => {
    await open('s1');
    await play('s1', [true, false, false]);
    expect(store().storyBest.s1).toBe(33);
    const bestLines = () => texts().filter((x) => x.includes('est result'));
    expect(bestLines()).toEqual([]); // the first one has nothing to stand beside
    await press(en.story.closeQuizA11y);
    await play('s1', [true, true, true]);
    expect(store().storyBest.s1).toBe(100);
    expect(bestLines()).toEqual([en.story.newBest('33%')]);
    await press(en.story.closeQuizA11y);
    await play('s1', [true, true, false]);
    expect(store().storyBest.s1).toBe(100);
    expect(bestLines()).toEqual([en.story.best('100%')]);
    expect(spoken.at(-1)).toContain(en.story.best('100%'));
    await press(en.story.closeQuizA11y);
    await play('s1', [true, true, true]);
    expect(bestLines()).toEqual([]);
  });

  it('keeps the text underneath out of reach', async () => {
    await open('s1');
    await press(/^Check your understanding/);
    const hidden = r.root.findAll((n) => n.props.accessibilityElementsHidden === true && n.props.importantForAccessibility === 'no-hide-descendants');
    expect(hidden.some((n) => n.findAll((x) => x.props.accessibilityHint === en.story.wordHintA11y).length > 0)).toBe(true);
  });
});

it('a story that is not there says so and leads back', async () => {
  await open('nope');
  expect(texts()).toContain(en.story.notFoundTitle);
  await press(en.common.goBack);
  expect(route()).toBe('List');
  expect(labels()).not.toContain(en.story.closeQuizA11y);
});
