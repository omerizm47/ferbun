import React from 'react';
import { StatusBar, Text } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeContext } from '../src/theme/themeContext';
import { darkColors, lightColors } from '../src/theme';
import { TEXT_CONTRAST, contrastRatio, solidPair } from '../src/theme/contrast';
import { LanguageProvider } from '../src/i18n/LanguageProvider';
import { Lang } from '../src/i18n/types';
import { stories, storyWordCount } from '../src/data/stories';
import { CKB_STORIES } from '../src/data/ckb/stories';
import { useProgressStore } from '../src/stores/progressStore';
import StoriesListScreen from '../src/screens/StoriesListScreen';

jest.mock('react-native-reanimated', () => jest.requireActual('react-native-reanimated/mock'));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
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

const Stack = createNativeStackNavigator();
const nav = createNavigationContainerRef<any>();
const Nothing = () => null;
const store = () => useProgressStore.getState();
const theme = { colors: lightColors, scheme: 'light' as const, mode: 'light' as const, setMode: () => {}, hydrated: true };
const metrics = { frame: { x: 0, y: 0, width: 360, height: 640 }, insets: { top: 24, bottom: 48, left: 0, right: 0 } };

let r: Rendered;

async function open(lang: Lang = 'en') {
  await AsyncStorage.setItem('@ferbun_lang', lang);
  await act(async () => {
    r = create(
      <SafeAreaProvider initialMetrics={metrics}>
        <ThemeContext.Provider value={theme}>
          <LanguageProvider>
            <NavigationContainer ref={nav}>
              <Stack.Navigator>
                <Stack.Screen name="List" component={StoriesListScreen} />
                <Stack.Screen name="Story" component={Nothing} />
              </Stack.Navigator>
            </NavigationContainer>
          </LanguageProvider>
        </ThemeContext.Provider>
      </SafeAreaProvider>,
    );
  });
}

const textNodes = (from: Node = r.root) => from.findAll((n) => n.type === Text);
const texts = (from?: Node) => textNodes(from).map((n) => [n.props.children].flat(Infinity).join(''));
const card = (title: string) => {
  const [found] = r.root.findAll((n) => typeof n.props.onPress === 'function' && !!n.props.accessibilityLabel?.startsWith(`${title}, `));
  if (!found) throw new Error(`No card "${title}"`);
  return found;
};

beforeEach(async () => {
  await AsyncStorage.clear();
  await store().resetProgress();
  store().setActiveTrack('kmr');
});
afterEach(async () => {
  await act(async () => { r?.unmount(); });
});

describe('a story card', () => {
  it('says level, length and questions in the learner’s language beside the Kurdish', async () => {
    await open();
    const words = storyWordCount(stories.find((s) => s.id === 's1')!);
    expect(texts(card('Mala Me'))).toEqual(expect.arrayContaining([
      'Destpêk · Beginner', `${words} words`, '2 min', '3 pirs · 3 questions', 'Bixwîne · Read',
    ]));
    expect(texts(card('Gur û Rovî'))).toContain('Navîn · Intermediate');
  });

  it('does so in Turkish', async () => {
    await open('tr');
    const words = storyWordCount(stories.find((s) => s.id === 's1')!);
    expect(texts(card('Mala Me'))).toEqual(expect.arrayContaining([
      'Destpêk · Başlangıç', `${words} kelime`, '2 dk', '3 pirs · 3 soru', 'Bixwîne · Oku',
    ]));
  });

  it('is one button that speaks all of it, the title with its meaning first', async () => {
    await open();
    const label = card('Mala Me').props.accessibilityLabel as string;
    expect(label).toMatch(/^Mala Me, Our Home\. Beginner\. \d+ words\. 2 min\. 3 questions\. /);
    expect(label).not.toContain('Finished');
  });

  it('shows and speaks that the story was finished, as soon as it is', async () => {
    await open();
    await act(async () => { store().markStoryComplete('s1'); });
    expect(texts(card('Mala Me'))).toContain('Te xwend · Finished');
    expect(texts(card('Mala Me'))).not.toContain('Bixwîne · Read');
    expect(card('Mala Me').props.accessibilityLabel).toContain('Finished');
  });

  it('shows and speaks the best quiz result, passed or not, and none when there is none', async () => {
    await open('tr');
    await act(async () => { store().recordStoryQuiz('s1', { percent: 33, passed: false }); });
    expect(texts(card('Mala Me'))).toEqual(expect.arrayContaining(['En iyi sonucun: %33', 'Bixwîne · Oku']));
    await act(async () => { store().recordStoryQuiz('s1', { percent: 100, passed: true }); });
    expect(texts(card('Mala Me'))).toEqual(expect.arrayContaining(['En iyi sonucun: %100', 'Te xwend · Okundu']));
    expect(card('Mala Me').props.accessibilityLabel).toContain('En iyi sonucun: %100');
    // Read before results were kept.
    await act(async () => { store().markStoryComplete('s3'); });
    expect(texts(card('Gur û Rovî')).join()).not.toContain('En iyi sonucun');
  });

  it('never cuts a text', async () => {
    await open();
    const cut = stories.flatMap((s) => textNodes(card(s.title))).filter((n) => n.props.numberOfLines !== undefined);
    expect(cut).toEqual([]);
  });

  it('opens its story', async () => {
    await open();
    await act(async () => card('Gur û Rovî').props.onPress());
    expect(nav.getCurrentRoute()).toMatchObject({ name: 'Story', params: { storyId: 's3' } });
  });
});

it('lists every story, the easier level first', async () => {
  await open();
  const shown = texts().filter((x) => /^(Destpêk|Navîn) · /.test(x));
  expect(shown).toHaveLength(stories.length);
  expect(shown).toEqual([...shown].sort());
});

it('works on Sorani, and leaves no separator where a Kurdish label is still missing', async () => {
  store().setActiveTrack('ckb');
  await open();
  const shown = texts(card(CKB_STORIES[0].title));
  expect(shown.some((x) => /Beginner$/.test(x))).toBe(true);
  expect(shown.filter((x) => /^\s*·|·\s*$/.test(x))).toEqual([]);
});

it('sets no status bar colour, which Android ignores and logs', async () => {
  await open();
  const [bar] = r.root.findAll((n) => n.type === StatusBar);
  expect(bar.props).not.toHaveProperty('backgroundColor');
});

it('every story colour carries a readable button label', () => {
  const faint = [...stories, ...CKB_STORIES].filter(({ accent }) => {
    const { fill, on } = solidPair(accent);
    return contrastRatio(on, fill) < TEXT_CONTRAST;
  });
  expect(faint).toEqual([]);
  for (const c of [lightColors, darkColors]) {
    for (const [text, bg] of [[c.successText, c.kurdishSoft], [c.fireText, c.fireSoft], [c.error, c.errorBg]]) {
      expect(contrastRatio(text, bg)).toBeGreaterThanOrEqual(TEXT_CONTRAST);
    }
  }
});
