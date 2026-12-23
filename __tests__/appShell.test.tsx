/** The shell around the screens: first start, replayed intro, failures, reminder taps and the crash screen. */
import React from 'react';
import { Appearance, BackHandler, Share, Text } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as Notifications from 'expo-notifications';
import { getTrack } from '../src/data/tracks';
import { LanguageProvider } from '../src/i18n/LanguageProvider';
import { STRINGS } from '../src/i18n/strings';
import AppNavigator from '../src/navigation/AppNavigator';
import ErrorBoundary from '../src/components/ui/ErrorBoundary';
import { CM_LESSON_KEY, ONBOARDING_KEY, useOnboardingStore } from '../src/stores/onboardingStore';
import { STORAGE_KEY, useProgressStore } from '../src/stores/progressStore';
import { useSettingsStore } from '../src/stores/settingsStore';
import { ThemeProvider, useTheme } from '../src/theme/ThemeProvider';

jest.mock('react-native-reanimated', () => jest.requireActual('react-native-reanimated/mock'));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('expo-localization', () => ({ getLocales: () => [{ languageCode: 'en' }] }));
jest.mock('../src/utils/haptics', () => ({
  haptics: { light: jest.fn(), medium: jest.fn(), selection: jest.fn(), success: jest.fn(), error: jest.fn() },
}));
jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(async () => null),
  getNotificationChannelAsync: jest.fn(async () => null),
  getPermissionsAsync: jest.fn(async () => ({ granted: false })),
  cancelAllScheduledNotificationsAsync: jest.fn(async () => {}),
  dismissAllNotificationsAsync: jest.fn(async () => {}),
  clearLastNotificationResponse: jest.fn(),
  getLastNotificationResponse: jest.fn(() => null),
  addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  AndroidImportance: {}, IosAuthorizationStatus: {}, SchedulableTriggerInputTypes: {},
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

const { en } = STRINGS;
const store = () => useProgressStore.getState();
const metrics = { frame: { x: 0, y: 0, width: 360, height: 640 }, insets: { top: 24, bottom: 48, left: 0, right: 0 } };
const kmr = getTrack('kmr').content;
const ckb = getTrack('ckb').content;
const firstLesson = (track: typeof kmr) => track.courses[0].units[0].lessons[0].id;

let r: Rendered | undefined;
const settle = () => act(async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); });

async function start(children: React.ReactNode = <AppNavigator />) {
  await act(async () => {
    r = create(
      <SafeAreaProvider initialMetrics={metrics}>
        <ThemeProvider><LanguageProvider>{children}</LanguageProvider></ThemeProvider>
      </SafeAreaProvider>,
    );
  });
  await settle();
}
const quit = async () => {
  await act(async () => { r?.unmount(); });
  r = undefined;
};

const texts = () => r!.root.findAll((n) => n.type === Text).map((n) => [n.props.children].flat(Infinity).filter((x) => typeof x === 'string' || typeof x === 'number').join(''));
const shows = (text: string) => texts().some((x) => x.includes(text));
const withLabel = (label: string) =>
  r!.root.findAll((n) => typeof n.props.onPress === 'function' && !!n.props.accessibilityLabel?.startsWith(label));
/** Taps what carries this label, or failing that the pressable around this text. */
async function tap(label: string) {
  const holds = (n: Node) => n.findAll((x) => x.type === Text && [x.props.children].flat(Infinity).join('') === label).length > 0;
  const targets = withLabel(label);
  const target = targets[0] ?? r!.root.findAll((n) => typeof n.props.onPress === 'function' && holds(n)).pop();
  if (!target) throw new Error(`Nothing to tap for "${label}" among: ${texts().join(' | ')}`);
  await act(async () => { target.props.onPress(); });
  await settle();
}
/** The params of this screen, if it is in the stack. */
const openOn = (name: string) => r!.root.findAll((n) => n.props.route?.name === name)[0]?.props.route.params;
const focusedTab = () => r!.root.findAll((n) => n.props.accessibilityRole === 'tab' && n.props.accessibilityState?.selected)[0]?.props.accessibilityLabel;

let backHandlers: (() => boolean | null | undefined)[];
const pressBack = async () => {
  await act(async () => { for (const handler of [...backHandlers].reverse()) if (handler()) break; });
  await settle();
};

beforeEach(async () => {
  jest.clearAllMocks();
  backHandlers = [];
  jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, handler) => {
    backHandlers.push(handler);
    return { remove: () => { backHandlers = backHandlers.filter((h) => h !== handler); } };
  });
  jest.spyOn(console, 'log').mockImplementation(() => {});
  await store().resetProgress();
  await AsyncStorage.clear();
  useProgressStore.setState({ hydrated: false, loadError: false, recovery: null, activeTrack: 'kmr' });
  useOnboardingStore.setState({ showOnboarding: null, loadError: false });
  useSettingsStore.setState({ hydrated: false, planOffered: false, notificationsEnabled: false, remindersWanted: false });
});
afterEach(async () => {
  await quit();
  jest.restoreAllMocks();
});

/** A learner who has been here before: past the intro, one lesson done. */
async function returning(trackId = 'kmr') {
  await AsyncStorage.multiSet([[ONBOARDING_KEY, 'true'], ['@ferbun_lang', 'en']]);
  useProgressStore.setState({ hydrated: true });
  store().setActiveTrack(trackId as 'kmr' | 'ckb');
  store().completeLesson(firstLesson(getTrack(trackId).content), 100, 15, 5);
  await settle();
}

describe('the first start', () => {
  it('reaches the first question in at most five taps, without a tour on the way', async () => {
    await start();
    let taps = 0;
    const step = async (label: string) => { taps++; await tap(label); };
    expect(shows(en.language.title)).toBe(true);
    await step(en.language.continue);
    expect(shows(en.onboarding.varietyTitle)).toBe(true);
    await step(en.common.continue);
    expect(shows(en.onboarding.levelTitle)).toBe(true);
    await step(en.onboarding.levelNew);
    expect(await AsyncStorage.getItem(CM_LESSON_KEY)).toBe('true');
    await step(en.lesson.startPractice);
    expect(openOn('Lesson').lessonId).toBe(firstLesson(kmr));
    expect(taps).toBeLessThanOrEqual(5);
    expect(shows(en.coach.kicker)).toBe(false);
    expect(await AsyncStorage.getItem(ONBOARDING_KEY)).toBe('true');
    expect(store()).toMatchObject({ activeTrack: 'kmr', totalXp: 0 });
  });

  it('has Kurmanji chosen, and says plainly what Sorani is not yet', async () => {
    await start();
    await tap(en.language.continue);
    const radio = (name: string) => withLabel(en.track.optionA11y(getTrack(name).endonym, en.track.names[name as 'kmr']))[0];
    expect(radio('kmr').props.accessibilityState).toEqual({ checked: true });
    expect(radio('ckb').props.accessibilityState).toEqual({ checked: false });
    expect(radio('ckb').props.accessibilityLabel).toContain(en.onboarding.varietyNotes.ckb);
    expect(shows(en.onboarding.varietyNotes.ckb!)).toBe(true);

    await act(async () => { radio('ckb').props.onPress(); });
    await tap(en.common.continue);
    expect(store().activeTrack).toBe('ckb');
    await tap(en.onboarding.levelNew);
    expect(openOn('Lesson')).toEqual({ lessonId: firstLesson(ckb), unitId: ckb.courses[0].units[0].id });
  });

  it('goes back a step at a time, to the language picker at the start', async () => {
    await start();
    await tap(en.language.continue);
    await tap(en.common.continue);
    await pressBack();
    expect(shows(en.onboarding.varietyTitle)).toBe(true);
    await pressBack();
    expect(shows(en.language.title)).toBe(true);
    await tap(en.language.continue);
    await tap(en.onboarding.changeLanguage);
    expect(shows(en.language.title)).toBe(true);
  });

  it('opens the placement test for someone who knows some, with Home behind it', async () => {
    await start();
    await tap(en.language.continue);
    await tap(en.common.continue);
    await tap(en.onboarding.levelSome);
    expect(shows(en.placement.title)).toBe(true);
    await tap(en.placement.leaveA11y);
    expect(shows(en.placement.title)).toBe(false);
    expect(focusedTab()).toBe(en.tabs.learn);
  });

  it('can be skipped to Home', async () => {
    await start();
    await tap(en.language.continue);
    await tap(en.common.continue);
    await tap(en.common.skip);
    expect(focusedTab()).toBe(en.tabs.learn);
  });
});

describe('the replayed intro', () => {
  const replay = async () => {
    await returning();
    await start();
    await act(async () => { await useOnboardingStore.getState().replayIntro(); });
    await settle();
  };

  it('asks nothing again, and going back on the first slide returns to Profile', async () => {
    await replay();
    expect(shows(en.onboarding.slides({ id: 'kmr' })[0].description)).toBe(true);
    expect(shows(en.onboarding.varietyTitle)).toBe(false);
    await pressBack();
    expect(focusedTab()).toBe(en.tabs.profile);
    expect(store().isLessonCompleted(firstLesson(kmr))).toBe(true);
  });

  it('steps back through the slides before it leaves', async () => {
    await replay();
    await tap(en.common.continue);
    await pressBack();
    expect(focusedTab()).toBeUndefined();
    await tap(en.onboarding.goBack);
    expect(focusedTab()).toBe(en.tabs.profile);
  });

  it('ends on Home after the last slide', async () => {
    await replay();
    for (let i = 0; i < 4; i++) await tap(en.common.continue);
    await tap(`Dest pê bike — ${en.onboarding.start}`);
    expect(focusedTab()).toBe(en.tabs.learn);
  });

  it('does not make a new learner of someone who closes the app during it', async () => {
    await replay();
    expect(await AsyncStorage.getItem(ONBOARDING_KEY)).toBe('true');
  });

  it('has a sample question that can be answered', async () => {
    await replay();
    await tap(en.common.continue);
    const wrong = en.onboarding.preview.opt2;
    await tap(wrong);
    expect(withLabel(wrong)[0].props.accessibilityState).toEqual({ disabled: true, selected: true });
  });
});

describe('progress that cannot be read', () => {
  it('is said so, and read again on retry, with nothing written meanwhile', async () => {
    await returning();
    const saved = await AsyncStorage.getItem(STORAGE_KEY);
    useProgressStore.setState({ hydrated: false, lessonProgress: {}, totalXp: 0 });
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const read = AsyncStorage.getItem as jest.Mock;
    const real = read.getMockImplementation()!;
    read.mockImplementation(async (key: string, ...rest: unknown[]) => {
      if (key === STORAGE_KEY) throw new Error('disk');
      return real(key, ...rest);
    });
    await start();
    for (let i = 0; i < 40 && !store().loadError; i++) await act(async () => { await new Promise((done) => setTimeout(done, 50)); });
    expect(shows(en.storage.loadErrorTitle)).toBe(true);

    read.mockImplementation(real);
    expect(await AsyncStorage.getItem(STORAGE_KEY)).toBe(saved);
    await tap(en.storage.retry);
    expect(focusedTab()).toBe(en.tabs.learn);
    expect(store().isLessonCompleted(firstLesson(kmr))).toBe(true);
  });
});

describe('a tapped reminder', () => {
  const response = (vocabId: string, trackId: string, id = vocabId) =>
    ({ notification: { request: { identifier: id, content: { data: { vocabId, trackId } } } } });
  const word = kmr.vocabulary[30];
  const other = ckb.vocabulary[30];
  const flashcard = () => openOn('Flashcard');
  const last = Notifications.getLastNotificationResponse as jest.Mock;
  const listener = () => (Notifications.addNotificationResponseReceivedListener as jest.Mock).mock.calls[0][0];

  it('opens its word when it started the app, and clears the lock screen', async () => {
    await returning();
    last.mockReturnValueOnce(response(word.id, 'kmr'));
    await start();
    expect(flashcard()).toEqual({ theme: word.theme, vocabId: word.id });
    expect(Notifications.dismissAllNotificationsAsync).toHaveBeenCalled();
  });

  it('switches to the variety of the word', async () => {
    await returning();
    await start();
    await act(async () => { listener()(response(other.id, 'ckb')); });
    await settle();
    expect(store().activeTrack).toBe('ckb');
    expect(flashcard()).toEqual({ theme: other.theme, vocabId: other.id });
  });

  it('keeps the score of a running marathon with the variety it was played in', async () => {
    await returning();
    await start();
    await tap(en.tabs.words);
    await tap(en.marathon.startA11y);
    await tap(en.marathon.startUntimed);
    const pair = r!.root.findAll((n) => n.props.accessible === true && kmr.vocabulary.some((w) => n.props.accessibilityLabel?.startsWith(`${w.wordKu}. `)))[0].props.accessibilityLabel;
    const fits = kmr.vocabulary.some((w) => pair === `${w.wordKu}. ${w.wordEn}`);
    await tap(fits ? en.marathon.correctA11y : en.marathon.wrongA11y);
    await act(async () => { listener()(response(other.id, 'ckb')); });
    await settle();
    expect(flashcard()).toEqual({ theme: other.theme, vocabId: other.id });
    expect(shows(other.wordKu)).toBe(true);
    expect(store().activeTrack).toBe('ckb');
    expect(store().rapidFireBest).toEqual({ kmr: 1 });
  });

  it('does not end a lesson of the other variety, and ignores a word that is gone', async () => {
    await start();
    await tap(en.language.continue);
    await tap(en.common.continue);
    await tap(en.onboarding.levelNew);
    await act(async () => { listener()(response(other.id, 'ckb')); listener()(response('gone', 'kmr')); });
    await settle();
    expect(store().activeTrack).toBe('kmr');
    expect(flashcard()).toBeUndefined();
  });
});

describe('a screen that fails to draw', () => {
  let broken = true;
  const Fragile = () => {
    if (broken) throw new Error('boom');
    return <Text>fine again</Text>;
  };
  beforeEach(() => { broken = true; jest.spyOn(console, 'error').mockImplementation(() => {}); });

  it('is replaced by a message, and drawn again on request', async () => {
    await start(<ErrorBoundary><Fragile /></ErrorBoundary>);
    expect(shows(en.crash.title)).toBe(true);
    broken = false;
    await tap(en.storage.retry);
    expect(shows('fine again')).toBe(true);
  });

  it('hands out the progress as an export, or as it lies on the disk, and changes nothing', async () => {
    const share = jest.spyOn(Share, 'share').mockResolvedValue({ action: Share.sharedAction });
    await returning();
    const saved = await AsyncStorage.getItem(STORAGE_KEY);
    await start(<ErrorBoundary><Fragile /></ErrorBoundary>);
    await tap(en.crash.saveCopy);
    expect(JSON.stringify(share.mock.calls[0][0])).toContain(firstLesson(kmr));

    useProgressStore.setState({ hydrated: false });
    await tap(en.crash.saveCopy);
    expect(share).toHaveBeenLastCalledWith({ message: saved });
    expect(await AsyncStorage.getItem(STORAGE_KEY)).toBe(saved);
  });
});

describe('the theme', () => {
  it('comes back as it was left, tells the system about a pinned mode, and hands the choice back', async () => {
    const set = jest.spyOn(Appearance, 'setColorScheme').mockImplementation(() => {});
    let theme!: ReturnType<typeof useTheme>;
    const Probe = () => { theme = useTheme(); return null; };
    await AsyncStorage.setItem('@ferbun_theme', 'dark');
    await start(<Probe />);
    expect(theme).toMatchObject({ mode: 'dark', scheme: 'dark' });
    expect(set).toHaveBeenLastCalledWith('dark');
    await act(async () => theme.setMode('light'));
    expect(set).toHaveBeenLastCalledWith('light');
    expect(await AsyncStorage.getItem('@ferbun_theme')).toBe('light');
    await act(async () => theme.setMode('system'));
    expect(set).toHaveBeenLastCalledWith(null);
  });
});
