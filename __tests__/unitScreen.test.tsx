import React from 'react';
import { AccessibilityInfo, StyleSheet, Text } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeContext } from '../src/theme/themeContext';
import { lightColors, XP_PER_LESSON_REPLAY } from '../src/theme';
import { LanguageProvider } from '../src/i18n/LanguageProvider';
import { lessonTitle, unitTitle } from '../src/i18n/content';
import { STRINGS } from '../src/i18n/strings';
import { Lang } from '../src/i18n/types';
import { getTrack, TrackId } from '../src/data/tracks';
import type { LessonRecord } from '../src/stores/progressMigration';
import { lessonXpOnOffer, useProgressStore } from '../src/stores/progressStore';
import { maxLessonXp } from '../src/utils/lessonScoring';
import { dayKey } from '../src/utils/dates';
import { isLessonUnlocked } from '../src/utils/unlock';
import { openerOf } from '../src/components/lesson/path';
import UnitScreen from '../src/screens/UnitScreen';

jest.mock('react-native-reanimated', () => jest.requireActual('react-native-reanimated/mock'));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('../src/navigation/AppNavigator', () => ({}));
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
const Stack = createNativeStackNavigator();
const nav = createNavigationContainerRef<any>();
const Nothing = () => null;
const store = () => useProgressStore.getState();
const theme = { colors: lightColors, scheme: 'light' as const, mode: 'light' as const, setMode: () => {}, hydrated: true };
const metrics = { frame: { x: 0, y: 0, width: 360, height: 640 }, insets: { top: 24, bottom: 48, left: 0, right: 0 } };

let r: Rendered | undefined;
let spoken: string[];

async function open(unitId: string, { lang = 'en', track = 'kmr' }: { lang?: Lang; track?: TrackId } = {}) {
  store().setActiveTrack(track);
  await AsyncStorage.setItem('@ferbun_lang', lang);
  await act(async () => {
    r = create(
      <SafeAreaProvider initialMetrics={metrics}>
        <ThemeContext.Provider value={theme}>
          <LanguageProvider>
            <NavigationContainer ref={nav}>
              <Stack.Navigator>
                <Stack.Screen name="MainTabs" component={Nothing} />
                <Stack.Screen name="Unit" component={UnitScreen as React.ComponentType} />
                <Stack.Screen name="Lesson" component={Nothing} />
                <Stack.Screen name="Flashcard" component={Nothing} />
              </Stack.Navigator>
            </NavigationContainer>
          </LanguageProvider>
        </ThemeContext.Provider>
      </SafeAreaProvider>,
    );
  });
  await act(async () => nav.navigate('Unit', { unitId, courseId: 'c' }));
}
const close = async () => {
  await act(async () => { r?.unmount(); });
  r = undefined;
};

/** The button whose label begins like this; a lesson card is labelled with its title first. */
const control = (label: string) => {
  const [found] = r!.root.findAll((n) =>
    typeof n.props.onPress === 'function' && typeof n.props.accessibilityLabel === 'string' && n.props.accessibilityLabel.startsWith(label));
  if (!found) throw new Error(`No control labelled "${label}"`);
  return found;
};
const press = async (label: string) => { await act(async () => control(label).props.onPress()); };
const plain = (children: unknown): string =>
  [children].flat(Infinity).map((x) => (x == null || typeof x === 'boolean' ? '' : String(x))).join('');
const textNodes = () => r!.root.findAll((n) => n.type === Text);
const texts = () => textNodes().map((n) => plain(n.props.children));
const route = () => nav.getCurrentRoute() as { name: string; params: any };

const kmr = getTrack('kmr').content;
const unit = (id: string) => kmr.getUnitById(id)!;
const title = (id: string, lang: Lang = 'en') => lessonTitle(kmr.getLessonById(id)!, lang);
const exerciseCount = (id: string) => kmr.getExercisesForLesson(id).length;
const setLessons = (records: Record<string, Partial<LessonRecord>>) =>
  useProgressStore.setState({
    lessonProgress: Object.fromEntries(Object.entries(records).map(([id, rec]) => [id, { completed: true, score: 100, ...rec } as LessonRecord])),
  });

beforeEach(async () => {
  await AsyncStorage.clear();
  await store().resetProgress();
  store().setActiveTrack('kmr');
  jest.clearAllMocks();
  spoken = [];
  jest.spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions').mockImplementation((text) => { spoken.push(text); });
  jest.spyOn(console, 'log').mockImplementation(() => {});
});
afterEach(async () => {
  await close();
  jest.restoreAllMocks();
});

describe('a lesson card', () => {
  it('says in words where the lesson stands and what it can still pay', async () => {
    const full = maxLessonXp(exerciseCount('l1_1'));
    setLessons({ l1_1: { score: 83, xpEarned: 9 } });
    await open('u1');
    expect(control(title('l1_1')).props.accessibilityLabel).toBe(
      [title('l1_1'), en.unit.statusDone('83%'), en.unit.tagVocab, en.unit.xpUpTo(full - 9)].join('. '));
    expect(control(title('l1_2')).props.accessibilityLabel).toContain(en.unit.statusOpen);
    expect(control(title('l1_3')).props.accessibilityLabel).toContain(en.unit.statusLocked(title('l1_2')));
    expect(control(title('l1_4')).props.accessibilityLabel).toContain(en.review.kicker);
    // Every one of these is on the card as well, not only spoken.
    expect(texts()).toEqual(expect.arrayContaining([
      en.unit.statusDone('83%'), en.unit.statusOpen, en.unit.statusLocked(title('l1_2')), en.unit.xpUpTo(full - 9), en.review.kicker,
    ]));
    await close();
    await open('u1', { lang: 'tr' });
    expect(texts()).toContain(tr.unit.statusDone('%83'));
  });

  it('says where a lesson was left, unless it was finished before or the note no longer fits', async () => {
    const queue = kmr.getOrderedExercisesForLesson('l1_2').map((e) => e.id);
    const draft = { queue, index: 2, missed: [], combo: 0, maxCombo: 0 };
    setLessons({ l1_1: {} });
    useProgressStore.setState({ lessonDrafts: { l1_2: draft } });
    await open('u1', { lang: 'tr' });
    expect(control(title('l1_2', 'tr')).props.accessibilityLabel).toContain(tr.lesson.halfway(3, queue.length));
    expect(texts()).toContain(tr.lesson.halfway(3, queue.length));
    await act(async () => useProgressStore.setState({ lessonDrafts: { l1_2: { ...draft, queue: queue.slice(1) } } }));
    expect(texts()).toContain(tr.unit.statusOpen);
    await act(async () => useProgressStore.setState({ lessonDrafts: { l1_2: draft } }));
    await act(async () => setLessons({ l1_1: {}, l1_2: { score: 80 } }));
    expect(texts()).toContain(tr.unit.statusDone('%80'));
  });

  it('promises no more than a run can pay', () => {
    const now = new Date(2026, 4, 20, 12);
    const full = maxLessonXp(6);
    expect(lessonXpOnOffer(undefined, 6, now)).toBe(full);
    expect(lessonXpOnOffer({ completed: false, score: 0, skipped: true } as LessonRecord, 6, now)).toBe(full);
    const done = { completed: true, score: 100, xpEarned: full } as LessonRecord;
    expect(lessonXpOnOffer(done, 6, now)).toBe(XP_PER_LESSON_REPLAY);
    expect(lessonXpOnOffer({ ...done, practisedOn: dayKey(now) }, 6, now)).toBe(0);
    expect(lessonXpOnOffer({ ...done, practisedOn: dayKey(new Date(2026, 4, 19, 12)) }, 6, now)).toBe(XP_PER_LESSON_REPLAY);
  });

  it('pays what it promised', () => {
    const total = exerciseCount('l1_1');
    for (let run = 0; run < 3; run++) {
      const offer = lessonXpOnOffer(store().lessonProgress.l1_1, total);
      expect(store().completeLesson('l1_1', 100, maxLessonXp(total), total).xpAwarded).toBe(offer);
    }
    expect(lessonXpOnOffer(store().lessonProgress.l1_1, total)).toBe(0);
  });

  it('shows its kind from the lesson type', async () => {
    const { courses } = getTrack('ckb').content;
    const culture = courses.flatMap((c) => c.units).flatMap((u) => u.lessons).find((l) => l.type === 'culture')!;
    await open(culture.unitId, { track: 'ckb', lang: 'tr' });
    expect(texts()).toContain(tr.unit.tagCulture);
  });

  it('is never dimmed through opacity', async () => {
    await open('u1');
    const faded = r!.root.findAll((n) => typeof n.props.accessibilityLabel === 'string' && typeof n.type === 'string'
      && (StyleSheet.flatten(n.props.style)?.opacity ?? 1) < 1);
    expect(faded).toEqual([]);
  });
});

describe('a locked lesson', () => {
  it('says what opens it, on screen and aloud, and leads there', async () => {
    await open('u1');
    expect(control(title('l1_3')).props.accessibilityState?.disabled).toBeFalsy();
    await press(title('l1_3'));
    expect(route().name).toBe('Unit');
    expect(texts()).toContain(en.unit.lockedNotice(title('l1_2')));
    expect(spoken).toEqual([en.unit.lockedNotice(title('l1_2'))]);
    await press(en.unit.goToLesson(title('l1_1')));
    expect(route()).toMatchObject({ name: 'Lesson', params: { lessonId: 'l1_1', unitId: 'u1' } });
  });

  it('of a unit that is still closed names the lesson before the unit', async () => {
    setLessons({ l1_1: {}, l1_2: {}, l1_3: {} });
    await open('u2', { lang: 'tr' });
    await press(title('l2_1', 'tr'));
    expect(texts()).toContain(tr.unit.lockedNotice(title('l1_4', 'tr')));
    await press(tr.unit.goToLesson(title('l1_4', 'tr')));
    expect(route()).toMatchObject({ name: 'Lesson', params: { lessonId: 'l1_4', unitId: 'u1' } });
  });

  it('has an opener whenever it is locked, and none when it is open', () => {
    for (const track of ['kmr', 'ckb'] as const) {
      const { courses } = getTrack(track).content;
      const ids = courses.flatMap((c) => c.units.flatMap((u) => u.lessons.map((l) => l.id)));
      for (const done of [0, 1, 4, 11, ids.length]) {
        const passed = new Set(ids.slice(0, done));
        const isPassed = (id: string) => passed.has(id);
        for (const id of ids) {
          const opener = openerOf(id, isPassed, courses);
          expect([id, done, !!opener]).toEqual([id, done, !isLessonUnlocked(id, isPassed, courses)]);
          if (opener) expect(passed.has(opener.id)).toBe(false);
        }
      }
    }
  });
});

describe('lessons the placement test skipped', () => {
  it('open what follows them and stay on offer themselves', async () => {
    store().skipLessons(['l1_1', 'l1_2']);
    await open('u1');
    expect(control(title('l1_1')).props.accessibilityLabel).toContain(en.unit.statusSkipped);
    expect(control(title('l1_3')).props.accessibilityLabel).toContain(en.unit.statusOpen);
    await press(title('l1_1'));
    expect(route()).toMatchObject({ name: 'Lesson', params: { lessonId: 'l1_1' } });
  });
});

describe('a finished unit', () => {
  it('leads to the next one, and back from there to the tabs', async () => {
    setLessons(Object.fromEntries(unit('u1').lessons.map((l) => [l.id, {}])));
    await open('u1');
    expect(texts()).toContain(en.unit.finished);
    const following = kmr.courses[0].units[1];
    await press(en.lesson.nextUnit(unitTitle(following, 'en')));
    expect(route()).toMatchObject({ name: 'Unit', params: { unitId: following.id } });
    expect(texts()).not.toContain(en.unit.finished);
    await act(async () => nav.goBack());
    expect(route().name).toBe('MainTabs');
  });

  it('points to review when the whole course is done', async () => {
    setLessons(Object.fromEntries(kmr.courses.flatMap((c) => c.units.flatMap((u) => u.lessons.map((l) => [l.id, {}])))));
    await open('u3');
    expect(texts()).toContain(en.unit.courseFinished);
    // That sentence belongs to the moment the last lesson ends. This page can be opened long after.
    expect(texts()).not.toContain(en.lesson.courseCompleteSub);
    await press(en.review.title);
    expect(route()).toMatchObject({ name: 'Flashcard', params: { mode: 'review' } });
  });
});
