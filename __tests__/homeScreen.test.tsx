/** Home for learners at every point of the course, and the placement test it leads to. */
import React from 'react';
import { BackHandler, Linking, ScrollView, StyleSheet, Text } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { TrackId, getTrack } from '../src/data/tracks';
import { LanguageProvider } from '../src/i18n/LanguageProvider';
import { STRINGS } from '../src/i18n/strings';
import { resolveChoices, unitTitle, vocabGloss } from '../src/i18n/content';
import type { Lang } from '../src/i18n/types';
import { ThemeContext } from '../src/theme/themeContext';
import { TEXT_CONTRAST, blend, contrastRatio } from '../src/theme/contrast';
import { darkColors, lightColors } from '../src/theme';
import { CM_HOME_KEY } from '../src/stores/onboardingStore';
import { STORAGE_KEY, useProgressStore } from '../src/stores/progressStore';
import * as reminders from '../src/stores/reminderSync';
import { useSettingsStore } from '../src/stores/settingsStore';
import * as confirm from '../src/utils/confirm';
import { wordOfDay } from '../src/utils/notifications';
import { isUnitUnlocked } from '../src/utils/unlock';
import { lockReason } from '../src/components/home/lockReason';
import HomeScreen from '../src/screens/HomeScreen';
import PlacementScreen from '../src/screens/PlacementScreen';
import ActionCard from '../src/components/home/ActionCard';
import AnswerSheet from '../src/components/ui/AnswerSheet';
import MotifTile from '../src/components/ui/MotifTile';
import ScreenHeader from '../src/components/ui/ScreenHeader';
import MultipleChoiceExercise from '../src/components/exercises/MultipleChoiceExercise';

jest.mock('react-native-reanimated', () => jest.requireActual('react-native-reanimated/mock'));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('expo-localization', () => ({ getLocales: () => [{ languageCode: 'en' }] }));
jest.mock('expo-notifications', () => ({ setNotificationHandler: jest.fn() }));
jest.mock('../src/utils/haptics', () => ({
  haptics: { light: jest.fn(), medium: jest.fn(), selection: jest.fn(), success: jest.fn(), error: jest.fn() },
}));
// The rest of the app is not under test here, only that Home leads to it.
jest.mock('../src/navigation/AppNavigator', () => ({}));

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
const Stack = createNativeStackNavigator();
const nav = createNavigationContainerRef<any>();
const Nothing = () => null;
const store = () => useProgressStore.getState();
const metrics = { frame: { x: 0, y: 0, width: 360, height: 640 }, insets: { top: 24, bottom: 48, left: 0, right: 0 } };

const theme = { colors: lightColors, scheme: 'light' as const, mode: 'light' as const, setMode: () => {}, hydrated: true };

let r: Rendered;
async function open(screen: 'MainTabs' | 'Placement' = 'MainTabs', lang: Lang = 'en') {
  await AsyncStorage.setItem('@ferbun_lang', lang);
  const routes = screen === 'Placement' ? [{ name: 'MainTabs' }, { name: 'Placement' }] : [{ name: 'MainTabs' }];
  await act(async () => {
    r = create(
      <SafeAreaProvider initialMetrics={metrics}>
        <ThemeContext.Provider value={theme}>
          <LanguageProvider>
            <NavigationContainer ref={nav} initialState={{ routes }}>
              <Stack.Navigator>
                <Stack.Screen name="MainTabs" component={HomeScreen} />
                <Stack.Screen name="Placement" component={PlacementScreen} />
                {['Lesson', 'Unit', 'Flashcard', 'Story', 'RapidFire'].map((name) => <Stack.Screen key={name} name={name} component={Nothing} />)}
              </Stack.Navigator>
            </NavigationContainer>
          </LanguageProvider>
        </ThemeContext.Provider>
      </SafeAreaProvider>,
    );
  });
}

const texts = () => r.root.findAll((n) => n.type === Text).map((n) => [n.props.children].flat(Infinity).filter((x) => typeof x === 'string' || typeof x === 'number').join(''));
const shows = (text: string) => texts().some((x) => x.includes(text));
const pressables = (label: string) =>
  r.root.findAll((n) => typeof n.props.onPress === 'function' && !!(n.props.accessibilityLabel ?? n.props.label)?.startsWith(label));
async function tap(label: string) {
  const [target] = pressables(label);
  if (!target) throw new Error(`Nothing to tap for "${label}" among: ${texts().join(' | ')}`);
  await act(async () => { target.props.onPress(); });
}
const at = () => ({ name: nav.getCurrentRoute()?.name, params: nav.getCurrentRoute()?.params });

const contentOf = (id: TrackId) => getTrack(id).content;
const lessonsOf = (id: TrackId) => contentOf(id).courses.flatMap((c) => c.units.flatMap((u) => u.lessons));
/** Lessons finished long enough ago for nothing about today to follow from it. */
const finish = (ids: string[]) =>
  useProgressStore.setState({
    lessonProgress: Object.fromEntries(ids.map((lessonId) => [lessonId, { lessonId, completed: true, score: 100, xpEarned: 15 }])) as any,
  });

beforeEach(async () => {
  await AsyncStorage.clear();
  await AsyncStorage.setItem(CM_HOME_KEY, 'true');
  await store().resetProgress();
  store().setActiveTrack('kmr');
  useSettingsStore.setState({ hydrated: true, planOffered: false, notificationsEnabled: false, remindersWanted: false, dailyGoalXp: 50, reminderHour: 18 });
});
afterEach(async () => {
  await act(async () => { r?.unmount(); });
  jest.restoreAllMocks();
});

describe.each<TrackId>(['kmr', 'ckb'])('Home in %s', (id) => {
  const { courses } = contentOf(id);
  const [first, second] = courses[0].units;
  beforeEach(() => store().setActiveTrack(id));

  it('leads a new learner straight to the first lesson, and offers the test', async () => {
    await open();
    await tap(`${en.common.continue}. ${first.titleKu}`);
    expect(at()).toEqual({ name: 'Lesson', params: { lessonId: first.lessons[0].id, unitId: first.id } });
    await act(async () => nav.goBack());
    await tap(en.placement.offerTitle);
    expect(at().name).toBe('Placement');
  });

  it('stops offering the test once a lesson is finished or skipped', async () => {
    store().skipLessons([first.lessons[0].id]);
    await open();
    expect(shows(en.placement.offerTitle)).toBe(false);
  });

  it('says that the next lesson was left halfway, and where', async () => {
    const queue = contentOf(id).getOrderedExercisesForLesson(first.lessons[0].id).map((e) => e.id);
    store().saveLessonDraft(first.lessons[0].id, { queue, index: 2, missed: [], combo: 2, maxCombo: 2 });
    await open();
    const line = en.lesson.halfway(3, queue.length);
    expect(shows(line)).toBe(true);
    expect(pressables(`${en.common.continue}. ${first.titleKu}`)[0].props.accessibilityLabel).toContain(line);
    await act(async () => store().saveLessonDraft(first.lessons[0].id, null));
    expect(shows(line)).toBe(false);
  });

  it('says where every unit stands, in words', async () => {
    finish([first.lessons[0].id]);
    await open();
    expect(shows(en.home.unitProgress(1, first.lessons.length))).toBe(true);
    const [card] = pressables(`${second.titleKu}, ${unitTitle(second, 'en')}`);
    expect(card.props.accessibilityLabel).toContain(en.home.unitLocked);
    expect(card.props.accessibilityLabel).toContain(en.home.opensAfterUnit(unitTitle(first, 'en')));
    expect(StyleSheet.flatten(card.props.style).opacity).toBeUndefined();
  });

  it('answers a tap on a locked unit with what opens it', async () => {
    await open();
    await tap(`${second.titleKu}, ${unitTitle(second, 'en')}`);
    expect(at().name).toBe('MainTabs');
    expect(shows(en.home.opensAfterUnit(unitTitle(first, 'en')))).toBe(true);
    await tap(en.home.goToUnit(unitTitle(first, 'en')));
    expect(at()).toEqual({ name: 'Unit', params: { unitId: first.id, courseId: courses[0].id } });
  });

  const required = courses.flatMap((c) => c.units).filter((u) => !u.lateAddition);
  it.each(required.slice(2).map((locked, i) => [locked.id, locked, i] as const))(
    'leads from the locked unit %s to the one it names, also when a later addition is next in line',
    async (_, locked, i) => {
      const opens = required[i + 1];
      finish(required.slice(0, i + 1).flatMap((u) => u.lessons.map((l) => l.id)));
      await open();
      await tap(`${locked.titleKu}, ${unitTitle(locked, 'en')}`);
      expect(shows(en.home.opensAfterUnit(unitTitle(opens, 'en')))).toBe(true);
      await tap(en.home.goToUnit(unitTitle(opens, 'en')));
      expect(at().params).toMatchObject({ unitId: opens.id });
    },
  );

  it('names the unit that opens the next course, and that unit does open it', async () => {
    const inCourse = courses[0].units.filter((u) => !u.lateAddition);
    const last = inCourse[inCourse.length - 1];
    const unit = courses[1].units[0];
    const label = `${unit.titleKu}, ${unitTitle(unit, 'en')}`;
    await open();
    await tap(label);
    expect(shows(en.home.opensAfterUnit(unitTitle(last, 'en')))).toBe(true);
    await tap(en.common.close);
    await act(async () => finish(inCourse.flatMap((u) => u.lessons.map((l) => l.id))));
    await tap(label);
    expect(at()).toEqual({ name: 'Unit', params: { unitId: unit.id, courseId: courses[1].id } });
  });

  it('has something to do after the last lesson', async () => {
    finish(lessonsOf(id).map((l) => l.id));
    await open();
    expect(shows(en.home.allDoneSub)).toBe(true);
    expect(pressables(en.home.skippedLesson)).toHaveLength(0);
    await tap(en.home.nextStory);
    expect(at()).toEqual({ name: 'Story', params: { storyId: contentOf(id).stories[0].id } });
    await act(async () => nav.goBack());
    await tap(en.marathon.title);
    expect(at().name).toBe('RapidFire');
  });

  it('points at a skipped lesson when nothing else is left of the course', async () => {
    const ids = lessonsOf(id).map((l) => l.id);
    finish(ids.slice(1));
    store().skipLessons([ids[0]]);
    await open();
    expect(shows(en.home.allDoneSub)).toBe(false);
    expect(shows(en.home.allBehindSub)).toBe(true);
    const queue = contentOf(id).getOrderedExercisesForLesson(ids[0]).map((ex) => ex.id);
    const row = () => pressables(en.home.skippedLesson)[0].props.accessibilityLabel;
    expect(row()).not.toContain(en.lesson.halfway(3, queue.length));
    await act(async () => { store().saveLessonDraft(ids[0], { queue, index: 2, missed: [], combo: 2, maxCombo: 2 }); });
    expect(row()).toContain(en.lesson.halfway(3, queue.length));
    await tap(en.home.skippedLesson);
    expect(at().params).toEqual({ lessonId: ids[0], unitId: first.id });
  });

  it('opens the word of the day in its deck', async () => {
    await open();
    const word = wordOfDay(new Date(), contentOf(id).vocabulary)!;
    await tap(`${en.home.wordOfDayKicker}: ${word.wordKu}, ${vocabGloss(word, 'en')}`);
    expect(at()).toEqual({ name: 'Flashcard', params: { theme: word.theme, vocabId: word.id } });
  });
});

describe('what locks a unit', () => {
  const unit = (id: string, lateAddition?: boolean) =>
    ({ id, lateAddition, lessons: [{ id: `${id}-l` }] }) as unknown as Parameters<typeof lockReason>[2][number]['units'][number];
  const courses = [
    { id: 'c1', units: [unit('a'), unit('late', true), unit('b')] },
    { id: 'c2', units: [unit('c', true), unit('d')] },
  ] as Parameters<typeof lockReason>[2];

  it.each([[courses], [contentOf('kmr').courses], [contentOf('ckb').courses]])('is the last unit missing before it, and nothing else', (all) => {
    // In the order they open, so finishing one of them means having finished those before it.
    const required = all.flatMap((c) => c.units).filter((u) => !u.lateAddition);
    all.forEach((course, ci) => course.units.forEach((u, ui) => {
      const lock = lockReason(ci, ui, all);
      if (!lock) {
        expect(isUnitUnlocked(ci, ui, () => false, all)).toBe(true);
        return;
      }
      const upTo = (n: number) => required.slice(0, n).flatMap((x) => x.lessons.map((l) => l.id));
      const at = required.indexOf(lock);
      expect(at).toBeGreaterThanOrEqual(0);
      expect(isUnitUnlocked(ci, ui, (l) => upTo(at + 1).includes(l), all)).toBe(true);
      expect(isUnitUnlocked(ci, ui, (l) => upTo(at).includes(l), all)).toBe(false);
    }));
  });
});

describe('a learner who updates from 1.5.4', () => {
  const units = contentOf('kmr').courses.flatMap((c) => c.units);
  const oldUnits = units.filter((u) => !u.lateAddition);
  const lessonIds = (list: typeof units) => list.flatMap((u) => u.lessons.map((l) => l.id));
  const card = (u: (typeof units)[number], lang: Lang = 'en') =>
    pressables(`${u.titleKu}, ${unitTitle(u, lang)}`)[0].props.accessibilityLabel as string;
  /** The settings as that version saved them: with no word about the question on Home. */
  const loadSettings = async (saved: Record<string, unknown>) => {
    await AsyncStorage.setItem('@ferbun_settings', JSON.stringify({
      notificationsEnabled: false, reminderHour: 20, dailyGoalXp: 50, soundEffectsEnabled: true, hapticsEnabled: true, cardDirection: 'ku_to_tr_en', ...saved,
    }));
    useSettingsStore.setState({ hydrated: false });
    await useSettingsStore.getState().loadFromStorage();
  };

  it('is not asked for the goal they set', async () => {
    await loadSettings({ dailyGoalXp: 150 });
    finish(lessonIds(oldUnits).slice(0, 2));
    await open();
    expect(shows('/ 150 XP')).toBe(true);
    expect(shows(en.plan.title)).toBe(false);
  });

  it.each([16, 40])('is not asked a first-start question after %i lessons, in either variety', async (n) => {
    await loadSettings({});
    finish(lessonIds(oldUnits).slice(0, n));
    await open();
    expect(shows(en.plan.title)).toBe(false);
    await act(async () => { store().setActiveTrack('ckb'); finish([lessonsOf('ckb')[0].id]); });
    expect(shows(en.plan.title)).toBe(false);
  });

  it('is told which units are new, on the way on and in the list', async () => {
    finish(lessonIds(oldUnits));
    await open();
    const late = units.filter((u) => u.lateAddition);
    const next = late[late.length - 1];
    const progress = en.home.unitAdded(en.home.unitProgress(0, next.lessons.length));
    expect(shows(progress)).toBe(true);
    expect(pressables(`${en.common.continue}. ${next.titleKu}`)[0].props.accessibilityLabel).toContain(progress);
    late.forEach((u) => expect(card(u)).toContain(en.home.unitAdded(en.home.unitLessons(u.lessons.length))));
    oldUnits.forEach((u) => expect(card(u)).toContain(en.home.unitDone));

    // From the end of the course back to its second unit, which has to be explained as well.
    await act(async () => finish(lessonIds([...oldUnits, next])));
    expect(pressables(`${en.common.continue}. ${late[0].titleKu}`)[0].props.accessibilityLabel)
      .toContain(en.home.unitAdded(en.home.unitProgress(0, late[0].lessons.length)));
    await act(async () => finish([...lessonIds([...oldUnits, next]), late[0].lessons[0].id]));
    expect(card(late[0])).toContain(`. ${en.home.unitProgress(1, late[0].lessons.length)}`);
  });

  it('is the only one who is: whoever takes the course in order sees no unit called new', async () => {
    finish(lessonIds(units.slice(0, 5)));
    await open('MainTabs', 'tr');
    units.forEach((u) => expect(card(u, 'tr')).not.toContain(tr.home.unitAdded('')));
  });
});

describe('the notices', () => {
  const day = (ago: number) => { const d = new Date(); d.setDate(d.getDate() - ago); return d.toDateString(); };

  it('tell of repaired progress once', async () => {
    useProgressStore.setState({ recovery: 'backup' });
    await open();
    expect(shows(en.storage.recovered.backup)).toBe(true);
    await tap(en.common.close);
    expect(shows(en.storage.recovered.backup)).toBe(false);
    expect(await AsyncStorage.getItem(STORAGE_KEY)).toBeTruthy();
  });

  it('say how to save a streak after a missed day', async () => {
    useProgressStore.setState({ streakRun: 6, streakCount: 6, lastActiveDate: day(2), forgivenDay: null } as any);
    await open();
    expect(shows(en.home.streakRescue(6))).toBe(true);
    expect(shows(en.home.streakForgiven)).toBe(false);
  });

  it('are absent on an ordinary day', async () => {
    await open();
    [en.storage.recovered.empty, en.home.streakForgiven, 'You missed yesterday'].forEach((text) => expect(shows(text)).toBe(false));
  });
});

describe('the offer of a daily goal', () => {
  it('comes with the first finished lesson, saves the choice and never returns', async () => {
    await open();
    expect(shows(en.plan.title)).toBe(false);
    await act(async () => finish([lessonsOf('kmr')[0].id]));
    expect(shows(en.plan.title)).toBe(true);
    await tap(en.plan.goalA11y(20));
    const on = jest.spyOn(reminders, 'turnRemindersOn').mockResolvedValue('on');
    await tap(en.common.save);
    expect(useSettingsStore.getState()).toMatchObject({ dailyGoalXp: 20, planOffered: true });
    expect(on).not.toHaveBeenCalled();
    expect(shows(en.plan.title)).toBe(false);
  });

  it('asks for the reminder only when it is switched on, and leads to the settings when refused', async () => {
    finish([lessonsOf('kmr')[0].id]);
    await open();
    const on = jest.spyOn(reminders, 'turnRemindersOn').mockResolvedValue('denied');
    const ask = jest.spyOn(confirm, 'confirmAction').mockImplementation(() => {});
    const settings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
    const [toggle] = r.root.findAll((n) => typeof n.props.onValueChange === 'function' && n.props.accessibilityLabel === en.plan.remind('18:00'));
    await act(async () => toggle.props.onValueChange(true));
    await tap(en.common.save);
    expect(on).toHaveBeenCalledWith('en');
    ask.mock.calls[0][0].onConfirm();
    expect(settings).toHaveBeenCalled();
  });

  it('can be turned down for good', async () => {
    finish([lessonsOf('kmr')[0].id]);
    await open();
    await tap(en.plan.notNow);
    expect(useSettingsStore.getState()).toMatchObject({ dailyGoalXp: 50, planOffered: true });
    expect(shows(en.plan.title)).toBe(false);
  });
});

describe('the look of Home', () => {
  const screen = (width: number, height: number, fontScale: number) =>
    jest.spyOn(jest.requireActual('react-native'), 'useWindowDimensions').mockReturnValue({ width, height, fontScale, scale: 2 });
  const parentOf = (n: Node) => (n as unknown as { parent: Node }).parent;

  it('keeps the header text readable on its panels, in both schemes', () => {
    [lightColors, darkColors].forEach((c) => c.headerGradient.forEach((stop) => {
      [stop, blend('#000000', stop, 0.18)].forEach((ground) => {
        expect(contrastRatio(c.onHeader, ground)).toBeGreaterThanOrEqual(TEXT_CONTRAST);
        expect(contrastRatio(c.onHeaderMuted, ground)).toBeGreaterThanOrEqual(TEXT_CONTRAST);
      });
    }));
  });

  it('lets the header scroll away on a small phone or with large text, and keeps it otherwise', async () => {
    const scrolls = async (height: number, fontScale: number) => {
      screen(390, height, fontScale);
      await open();
      const inside = r.root.findAll((n) => n.type === ScrollView)[0].findAll((n) => n.type === Text && n.props.children === 'FÊRBÛN').length > 0;
      await act(async () => { r.unmount(); });
      return inside;
    };
    expect(await scrolls(640, 1)).toBe(true);
    expect(await scrolls(844, 2)).toBe(true);
    expect(await scrolls(844, 1)).toBe(false);
  });

  it('opens at the top again after a reset and in another variety, and stays put otherwise', async () => {
    const list = () => (r.root.findAll((n) => n.type === ScrollView)[0] as unknown as { instance: unknown }).instance;
    const [one, two] = lessonsOf('kmr').map((l) => l.id);
    finish([one]);
    await open();
    const kept = list();
    expect(kept).toBeTruthy();
    await act(async () => { finish([one, two]); });
    expect(list()).toBe(kept);
    await act(async () => { await store().resetProgress(); });
    const fresh = list();
    expect(fresh).not.toBe(kept);
    await act(async () => { store().setActiveTrack('ckb'); });
    expect(list()).not.toBe(fresh);
  });

  it('says the goal and its number once to a screen reader', async () => {
    await open();
    const count = '0 / 50 XP';
    const hidden = (n: Node | null): boolean => !!n && (n.props.importantForAccessibility === 'no-hide-descendants' || hidden(parentOf(n)));
    const spoken = r.root.findAll((n) => n.type === Text && !hidden(n)).map((n) => [n.props.children].flat().join(''));
    expect(spoken).not.toContain(count);
    expect(spoken).not.toContain(en.reminders.dailyGoal);
    expect(spoken).toContain(en.reminders.goalRemaining(50));
    const [bar] = r.root.findAll((n) => n.props.accessibilityRole === 'progressbar');
    expect(bar.props).toMatchObject({ accessibilityLabel: en.reminders.dailyGoal, accessibilityValue: { now: 0, text: count } });
  });

  it('gives the text of a card its whole width when it is large for the screen', async () => {
    const beside = async (width: number, fontScale: number) => {
      screen(width, 640, fontScale);
      await open();
      const [card] = r.root.findAll((n) => n.type === ActionCard);
      const [tile] = card.findAll((n) => n.type === MotifTile);
      const together = parentOf(tile).findAll((n) => n.type === Text).length > 0;
      expect(card.findAll((n) => n.type === Text).length).toBeGreaterThan(0);
      await act(async () => { r.unmount(); });
      return together;
    };
    expect(await beside(320, 1)).toBe(true);
    expect(await beside(390, 1.3)).toBe(true);
    expect(await beside(320, 1.3)).toBe(false);
    expect(await beside(360, 2)).toBe(false);
  });

  it('gives one tip on the first visit, that the intro does not give', async () => {
    await AsyncStorage.removeItem(CM_HOME_KEY);
    await open('MainTabs', 'tr');
    expect(shows(tr.home.coach[0].title)).toBe(true);
    expect(shows('1 / 1')).toBe(false);
  });
});

describe('the header of a page', () => {
  const texts = async (width: number, fontScale: number) => {
    jest.spyOn(jest.requireActual('react-native'), 'useWindowDimensions').mockReturnValue({ width, height: 640, fontScale, scale: 2 });
    await act(async () => {
      r = create(
        <ThemeContext.Provider value={theme}>
          <LanguageProvider>
            <ScreenHeader titleKu="Çar Demsalên Salê" titleEn="Four seasons" onBack={() => {}} right={<MotifTile icon="book" color="#E85D00" />} />
          </LanguageProvider>
        </ThemeContext.Provider>,
      );
    });
    return r.root.findAll((n) => n.type === Text);
  };

  it.each([[390, 1], [320, 1.3], [320, 2]])('never cuts the title, on a %i pt screen at %f', async (width, fontScale) => {
    const shown = await texts(width, fontScale);
    expect(shown.map((n) => n.props.children)).toEqual(['FOUR SEASONS', 'Çar Demsalên Salê']);
    shown.forEach((n) => expect(n.props.numberOfLines).toBeUndefined());
  });

  it('drops the decoration, and keeps the way back, when the title needs the room', async () => {
    const tiles = () => r.root.findAll((n) => n.type === MotifTile).length;
    await texts(390, 1);
    expect(tiles()).toBe(1);
    await act(async () => { r.unmount(); });
    await texts(320, 1.3);
    expect(tiles()).toBe(0);
    expect(pressables(en.common.goBack).length).toBeGreaterThan(0);
  });
});

describe('the placement test', () => {
  const units = contentOf('kmr').courses.flatMap((c) => c.units);
  const lessonIds = (list: typeof units) => list.flatMap((u) => u.lessons.map((l) => l.id));
  let back: (() => boolean | null | undefined)[] = [];
  beforeEach(() => {
    back = [];
    jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_e, handler) => {
      back.push(handler);
      return { remove: () => { back = back.filter((h) => h !== handler); } };
    });
  });

  /** Answers the question on the screen; the sheet with the result stays open. */
  async function give(right: boolean) {
    const [question] = r.root.findAll((n) => typeof n.props.onAnswer === 'function' && !!n.props.exercise);
    await act(async () => question.props.onAnswer(right));
  }
  /** The same, and moves on. */
  async function answer(right: boolean) {
    await give(right);
    // Home lies underneath, with a "continue" of its own.
    const next = pressables(en.common.continue).pop()!;
    await act(async () => { next.props.onPress(); });
  }
  const pass = async (n: number) => { for (let i = 0; i < n * 2; i++) await answer(true); };
  const lose = async (n = 1) => { for (let i = 0; i < n * 2; i++) await answer(false); };
  const goBack = () => act(async () => { back[back.length - 1](); });

  it('stops after a unit it lost, says where to start, and skips only on a yes', async () => {
    const before = { ...store() };
    const hard = units.findIndex((u, i) => i > 1 && !u.lateAddition);
    await open('Placement');
    expect(shows(`${unitTitle(units[0], 'en')} · ${en.placement.question(1, 3)}`)).toBe(true);
    await pass(hard);
    await lose();
    expect(shows(en.placement.startAt(unitTitle(units[hard], 'en')))).toBe(true);
    const skipped = lessonIds(units.slice(0, hard));
    expect(shows(en.placement.skips(skipped.length))).toBe(true);
    expect(store().lessonProgress).toEqual(before.lessonProgress);

    await tap(en.placement.accept);
    skipped.forEach((l) => {
      expect(store().isLessonPassed(l)).toBe(true);
      expect(store().isLessonCompleted(l)).toBe(false);
    });
    expect(store()).toMatchObject({ totalXp: 0, streakCount: 0, dailyXp: 0, vocabMastery: before.vocabMastery });
    expect(at()).toEqual({ name: 'Lesson', params: { lessonId: units[hard].lessons[0].id, unitId: units[hard].id } });
  });

  it('goes on after a unit the course does not need, and leaves only that one to be done', async () => {
    expect(units[1].lateAddition).toBe(true);
    await open('Placement');
    await pass(1);
    await lose();
    expect(shows(`${unitTitle(units[2], 'en')} · ${en.placement.question(1, 3)}`)).toBe(true);
    await pass(units.length - 2);
    expect(shows(en.placement.startAt(unitTitle(units[1], 'en')))).toBe(true);
    expect(shows(en.placement.skips(lessonIds(units).length - units[1].lessons.length))).toBe(true);
    await tap(en.placement.accept);
    expect(at().params).toEqual({ lessonId: units[1].lessons[0].id, unitId: units[1].id });
    expect(lessonIds(units).filter((l) => !store().isLessonPassed(l))).toEqual(lessonIds([units[1]]));
  });

  it('changes nothing on a no', async () => {
    await open('Placement');
    await pass(1);
    await lose(2);
    await tap(en.placement.decline);
    expect(store().lessonProgress).toEqual({});
    expect(at().params).toEqual({ lessonId: units[0].lessons[0].id, unitId: units[0].id });
  });

  it('sends whoever passes nothing to the first lesson', async () => {
    await open('Placement');
    await lose();
    expect(shows(en.placement.fromStart)).toBe(true);
    await tap(en.placement.startFirst);
    expect(at().params).toEqual({ lessonId: units[0].lessons[0].id, unitId: units[0].id });
  });

  it('can be left at any time, and still gives the result of what was passed', async () => {
    await open('Placement');
    await pass(1);
    await goBack();
    expect(shows(en.placement.startAt(unitTitle(units[1], 'en')))).toBe(true);
    await goBack();
    expect(at().name).toBe('MainTabs');
    expect(store().lessonProgress).toEqual({});
  });

  it('counts the answer whose sheet is still open when it is left', async () => {
    await open('Placement');
    await answer(true);
    await give(true);
    await goBack();
    expect(shows(en.placement.startAt(unitTitle(units[1], 'en')))).toBe(true);
    expect(shows(en.placement.skips(units[0].lessons.length))).toBe(true);
  });

  it('has no result to give before a unit is passed', async () => {
    await open('Placement');
    await answer(true);
    await give(false);
    await goBack();
    expect(at().name).toBe('MainTabs');
  });

  it('goes to the end of the course for someone who knows it all', async () => {
    await open('Placement');
    for (let i = 0; i < 200 && pressables(en.placement.acceptAll).length === 0; i++) await answer(true);
    expect(shows(en.placement.allPassed)).toBe(true);
    await tap(en.placement.acceptAll);
    expect(lessonsOf('kmr').every((l) => store().isLessonPassed(l.id))).toBe(true);
    expect(at().name).toBe('MainTabs');
  });

  it('takes "I don’t know" for a choice, shows the answer and calls nothing wrong', async () => {
    await open('Placement');
    const [question] = r.root.findAll((n) => n.type === MultipleChoiceExercise);
    await tap(en.exercises.dontKnow);
    const [sheet] = r.root.findAll((n) => n.type === AnswerSheet);
    expect(sheet.props).toMatchObject({ correct: false, gaveUp: true, correctAnswer: [resolveChoices(question.props.exercise, 'en').correct].flat()[0] });
  });
});
