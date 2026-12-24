import React from 'react';
import { Text } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeContext } from '../src/theme/themeContext';
import { lightColors } from '../src/theme';
import { LanguageProvider } from '../src/i18n/LanguageProvider';
import { lessonTitle, resolveChoices, unitDescription, unitTitle } from '../src/i18n/content';
import { STRINGS } from '../src/i18n/strings';
import { resolveChrome } from '../src/data/chrome';
import { getTrack } from '../src/data/tracks';
import type { Exercise } from '../src/data/types';
import type { LessonRecord } from '../src/stores/progressMigration';
import { useProgressStore } from '../src/stores/progressStore';
import { useSettingsStore } from '../src/stores/settingsStore';
import FlashcardScreen from '../src/screens/FlashcardScreen';
import HomeScreen from '../src/screens/HomeScreen';
import LessonScreen from '../src/screens/LessonScreen';
import PlacementScreen from '../src/screens/PlacementScreen';

jest.mock('react-native-reanimated', () => jest.requireActual('react-native-reanimated/mock'));
jest.mock('../src/navigation/AppNavigator', () => ({}));
jest.mock('../src/utils/sounds', () => ({ playSound: jest.fn(), playWord: jest.fn(), stopWord: jest.fn(), recordingNow: () => undefined, watchReading: () => () => {} }));
jest.mock('../src/utils/haptics', () => ({
  haptics: { light: jest.fn(), medium: jest.fn(), selection: jest.fn(), success: jest.fn(), error: jest.fn() },
}));

interface Node { props: Record<string, any>; type: unknown; findAll: (test: (n: Node) => boolean) => Node[] }
interface Rendered { root: Node; unmount: () => void }
// react-test-renderer ships without types; this is the part of it used here.
const { act, create } = jest.requireActual<{ act: (run: () => unknown) => Promise<void>; create: (el: React.ReactElement) => Rendered }>('react-test-renderer');

const { en: t } = STRINGS;
const Stack = createNativeStackNavigator();
const nav = createNavigationContainerRef<any>();
const Nothing = () => null;
const content = getTrack('kmr').content;
const chrome = resolveChrome(getTrack('kmr').chrome);
const store = () => useProgressStore.getState();
const units = content.courses.flatMap((c) => c.units);
const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, bottom: 34, left: 0, right: 0 } };
const theme = { colors: lightColors, scheme: 'light' as const, mode: 'light' as const, setMode: () => {}, hydrated: true };
const fresh = useProgressStore.getState();

let r: Rendered | undefined;

async function open(name: string, params?: object) {
  await act(async () => {
    r = create(
      <SafeAreaProvider initialMetrics={metrics}>
        <ThemeContext.Provider value={theme}>
          <LanguageProvider>
            <NavigationContainer ref={nav}>
              <Stack.Navigator>
                <Stack.Screen name="MainTabs" component={name === 'MainTabs' ? HomeScreen : Nothing} />
                <Stack.Screen name="Lesson" component={LessonScreen as React.ComponentType} />
                <Stack.Screen name="Flashcard" component={FlashcardScreen as React.ComponentType} />
                <Stack.Screen name="Placement" component={PlacementScreen} />
              </Stack.Navigator>
            </NavigationContainer>
          </LanguageProvider>
        </ThemeContext.Provider>
      </SafeAreaProvider>,
    );
  });
  if (name !== 'MainTabs') await act(async () => nav.navigate(name, params));
}
const close = async () => { await act(async () => { r?.unmount(); }); r = undefined; };

const buttons = (label: string | RegExp) => r!.root.findAll((n) => typeof n.props.onPress === 'function' && !n.props.disabled
  && (typeof label === 'string' ? n.props.accessibilityLabel === label : label.test(n.props.accessibilityLabel ?? '')));
const has = (label: string | RegExp) => buttons(label).length > 0;
const press = async (label: string | RegExp) => {
  const [first] = buttons(label);
  if (!first) throw new Error(`Nothing to press labelled "${label}"`);
  await act(async () => first.props.onPress());
};
const texts = () => r!.root.findAll((n) => n.type === Text).map((n) => [n.props.children].flat(Infinity).filter((x) => typeof x === 'string' || typeof x === 'number').join(''));
const question = (): Exercise | undefined => r!.root.findAll((n) => !!n.props.exercise && typeof n.props.onAnswer === 'function')[0]?.props.exercise;
/** Reports an answer the way the question on the page would. */
const answer = (right: boolean) => act(async () => r!.root.findAll((n) => !!n.props.exercise && typeof n.props.onAnswer === 'function')[0].props.onAnswer(right));
const where = () => nav.getCurrentRoute()?.name;
const wait = (ms: number) => act(async () => { await new Promise((done) => setTimeout(done, ms)); });

const done = (ids: string[]): Record<string, LessonRecord> =>
  Object.fromEntries(ids.map((lessonId) => [lessonId, { lessonId, completed: true, score: 90, completedAt: new Date().toISOString(), xpEarned: 10 }]));
const lessonsOf = (...ids: string[]) => units.filter((u) => ids.includes(u.id)).flatMap((u) => u.lessons.map((l) => l.id));

// Every test begins a second after the last one, when no sheet is still on its way out.
let later = 0;
beforeAll(() => {
  const now = Date.now.bind(Date);
  jest.spyOn(Date, 'now').mockImplementation(() => now() + later);
});
beforeEach(async () => {
  later += 1000;
  await AsyncStorage.clear();
  useProgressStore.setState({ ...fresh, hydrated: true }, true);
  useSettingsStore.setState({ hydrated: true, planOffered: false, notificationsEnabled: false, remindersWanted: false });
});
afterEach(close);

describe('a lesson', () => {
  const { id: lessonId, unitId } = units[0].lessons[0];
  const total = content.getOrderedExercisesForLesson(lessonId).length;

  it('left halfway goes on at the same question, and is over when every question was right', async () => {
    await open('Lesson', { lessonId, unitId });
    await press(t.lesson.practice);
    await answer(true);
    await press(t.common.continue);
    await answer(true);
    await press(t.common.continue);
    const at = question()!.id;
    await press(t.common.close);
    expect(where()).toBe('MainTabs');
    await close();

    await open('Lesson', { lessonId, unitId });
    expect(texts()).toContain(t.lesson.resumeSub(3, total));
    await press(t.common.continue);
    expect(question()!.id).toBe(at);

    await answer(false); // comes again at the end
    for (let i = 0; i < total && question(); i++) {
      await press(t.common.continue);
      if (question()) await answer(true);
    }
    expect(texts()).toContain(t.lesson.firstTry(total - 1, total));
    expect(store().lessonProgress[lessonId]).toMatchObject({ completed: true });
    expect(store().lessonDrafts[lessonId]).toBeUndefined();
  });

  it('is not asked about when the button that led there said it goes on', async () => {
    await open('Lesson', { lessonId, unitId });
    await press(t.lesson.practice);
    await answer(true);
    await close();
    await open('Lesson', { lessonId, unitId, resume: true });
    expect(texts()).not.toContain(t.lesson.resumeTitle);
    expect(question()).toBeDefined();
  });

  it('can be started over, with its words shown again', async () => {
    await open('Lesson', { lessonId, unitId });
    await press(t.lesson.practice);
    await answer(true);
    await close();
    await open('Lesson', { lessonId, unitId });
    await press(t.lesson.startOver);
    expect(has(t.lesson.practice)).toBe(true);
    expect(store().lessonDrafts[lessonId]).toBeUndefined();
  });

  it('done before keeps its words back until they are asked for', async () => {
    store().completeLesson(lessonId, 100, 15, 5);
    await open('Lesson', { lessonId, unitId });
    const word = content.getLessonTeachCards(lessonId, 'en')[0].ku;
    expect(texts()).toContain(t.lesson.recallTitle);
    expect(texts()).not.toContain(word);
    await press(t.lesson.showWords);
    expect(texts()).toContain(word);
  });
});

describe('word cards', () => {
  const show = async () => { await wait(310); await press(t.cards.showMeaning); await wait(310); };
  const theme = content.vocabThemes[0].id;

  it('cannot be rated unseen, and an answer can be taken back with everything it brought', async () => {
    await open('Flashcard', { theme });
    expect(has(t.cards.know)).toBe(false);
    await show();
    await press(t.cards.know);
    expect(Object.keys(store().vocabMastery)).toHaveLength(1);
    expect(store().totalXp).toBe(1);
    await press(t.cards.undo);
    expect(store().vocabMastery).toEqual({});
    expect(store().totalXp).toBe(0);
    // Its answer was seen already, so both ways to rate it are there at once.
    expect(has(t.cards.know) && has(t.cards.still)).toBe(true);
    expect(has(t.cards.undo)).toBe(false);
  });

  it('close at once when left early, and stay to tell when something was won', async () => {
    await open('Flashcard', { theme });
    await show();
    await press(t.cards.know);
    await press(t.common.close);
    expect(where()).toBe('MainTabs');
    await close();

    await act(async () => { useProgressStore.setState({ totalXp: 99, currentLevel: 1 }); });
    await open('Flashcard', { theme });
    await show();
    await press(t.cards.know);
    await press(t.common.close);
    expect(where()).toBe('Flashcard');
    expect(texts()).toEqual(expect.arrayContaining([t.cards.leftTitle, t.rewards.level(2)]));
  });

  it('go on with the answer of the next card hidden, also when the last one was turned already', async () => {
    const yesterday = new Date(Date.now() - 86_400_000).toISOString();
    const due = content.vocabulary.slice(0, 3).map(({ id }) => [id, { vocabId: id, masteryLevel: 1, nextReviewAt: yesterday, lastReviewedAt: yesterday }]);
    await act(async () => { useProgressStore.setState({ totalXp: 99, currentLevel: 1, vocabMastery: Object.fromEntries(due) }); });
    await open('Flashcard', { mode: 'review' });
    await show();
    await press(t.cards.know);
    await show();
    await press(t.common.close);
    await press(new RegExp(`${t.common.continue}$`));
    expect([has(t.cards.showMeaning), has(t.cards.know)]).toEqual([true, false]);
  });

  it('can be listened to where the word is recorded, but not while the word is what is asked', async () => {
    const listen = t.words.listen('heval');
    const { id: vocabId, theme: about } = content.vocabulary.find((w) => w.wordKu === 'heval')!;
    await open('Flashcard', { theme: about, vocabId });
    expect(has(listen)).toBe(true);
    await close();
    useSettingsStore.setState({ cardDirection: 'tr_en_to_ku' });
    await open('Flashcard', { theme: about, vocabId });
    expect(has(listen)).toBe(false);
    await wait(310);
    await press(t.cards.showKurdish);
    expect(has(listen)).toBe(true);
    await close();
    useSettingsStore.setState({ cardDirection: 'ku_to_tr_en' });
    const silent = content.vocabulary.find((w) => !content.getRecording(w.id))!;
    await open('Flashcard', { theme: silent.theme, vocabId: silent.id });
    expect(has(t.words.listen(silent.wordKu))).toBe(false);
  });

  it('open at the word that was asked for', async () => {
    const word = content.vocabulary.find((w) => w.theme !== theme)!;
    await open('Flashcard', { theme: word.theme, vocabId: word.id });
    expect(texts()).toContain(word.wordKu);
  });
});

describe('the first page', () => {
  it('offers the test to a newcomer only, and a plan only after the first lesson', async () => {
    await open('MainTabs');
    expect([has(new RegExp(`^${t.home.placement.replace('?', '\\?')}`)), has(new RegExp(`^${t.home.plan}`))]).toEqual([true, false]);
    await close();
    await act(async () => { useProgressStore.setState({ lessonProgress: done([units[0].lessons[0].id]) }); });
    await open('MainTabs');
    expect([has(new RegExp(`^${t.home.placement.replace('?', '\\?')}`)), has(new RegExp(`^${t.home.plan}`))]).toEqual([false, true]);
  });

  it('says how far the next lesson is when it was left halfway', async () => {
    const { id, unitId } = units[0].lessons[0];
    await open('Lesson', { lessonId: id, unitId });
    await press(t.lesson.practice);
    await answer(true);
    await close();
    await open('MainTabs');
    expect(texts()).toContain(t.home.halfway(2, content.getOrderedExercisesForLesson(id).length));
    expect(has(new RegExp(`^${t.common.continue}: `))).toBe(true);
  });

  it('marks what was added for someone past it, and leads on from where they were', async () => {
    await act(async () => { useProgressStore.setState({ lessonProgress: done(lessonsOf('u1', 'u2', 'u3', 'u4')) }); });
    await open('MainTabs');
    const late = units.filter((u) => u.lateAddition).map((u) => unitTitle(u, 'en'));
    late.forEach((title) => expect(has(new RegExp(`^${title}, .*\\. ${t.home.added}$`))).toBe(true));
    expect(texts()).toContain(lessonTitle(units.find((u) => u.id === 'u5')!.lessons[0], 'en'));
  });

  it('a locked unit names the one that opens it and leads there', async () => {
    await open('MainTabs');
    await press(new RegExp(`^${unitTitle(units.find((u) => u.id === 'u2')!, 'en')}`));
    const first = unitTitle(units[0], 'en');
    expect(texts()).toContain(`${t.unit.lockedUnit(first)}.`);
    await press(t.unit.goTo(first));
    expect(has(`${lessonTitle(units[0].lessons[0], 'en')}: ${t.home.start}`)).toBe(true);
  });
});

describe('a sheet', () => {
  const lesson = units[0].lessons[0];
  const unitRow = new RegExp(`^${unitTitle(units[0], 'en')}, `);

  it('that follows another waits until that is gone, because iOS would drop it', async () => {
    await open('Lesson', { lessonId: lesson.id, unitId: lesson.unitId });
    await press(t.lesson.practice);
    await answer(true);
    await close();
    await open('MainTabs');
    await press(unitRow);
    await press(new RegExp(`^${lessonTitle(lesson, 'en')}\\. `));
    expect(where()).toBe('Lesson');
    expect(texts()).not.toContain(t.lesson.resumeTitle);
    await wait(500);
    expect(texts()).toContain(t.lesson.resumeTitle);
  });

  it('makes room for a page that opens on top of its own, and is there again afterwards', async () => {
    const inSheet = unitDescription(units[0], 'en');
    await open('MainTabs');
    await press(unitRow);
    expect(texts()).toContain(inSheet);
    await act(async () => nav.navigate('Flashcard', { theme: content.vocabThemes[0].id }));
    expect(texts()).not.toContain(inSheet);
    await press(t.common.close);
    await wait(500);
    expect(where()).toBe('MainTabs');
    expect(texts()).toContain(inSheet);
  });
});

describe('the placement test', () => {
  /** Answers through the controls, right or not at all. */
  const reply = async (right: boolean) => {
    const ex = question()!;
    if (!right) return press(t.exercises.dontKnow);
    if (ex.type !== 'multiple_choice') return answer(true);
    const correct = [resolveChoices(ex, 'en').correct].flat()[0];
    return press(has(correct) ? correct : correct.split(/\s*[,;/]\s*/)[0]);
  };

  it('skips the units that were passed, if the learner agrees, and starts after them', async () => {
    await open('Placement');
    for (let i = 0; i < 60 && question(); i++) {
      const unit = units.find((u) => u.lessons.some((l) => l.id === question()!.lessonId))!;
      await reply(['u1', 'u11'].includes(unit.id));
      await press(t.common.continue);
    }
    const start = units.find((u) => u.id === 'u2')!;
    expect(texts()).toContain(t.placement.startAt(unitTitle(start, 'en')));
    expect(store().lessonProgress).toEqual({});
    await press(t.placement.accept);
    expect(nav.getCurrentRoute()).toMatchObject({ name: 'Lesson', params: { lessonId: start.lessons[0].id } });
    expect(lessonsOf('u1', 'u11').every((id) => store().isLessonPassed(id) && !store().isLessonCompleted(id))).toBe(true);
    expect(store().totalXp).toBe(0);
  });

  it('left after a pass still says where to start', async () => {
    await open('Placement');
    while (units.find((u) => u.lessons.some((l) => l.id === question()!.lessonId))!.id === 'u1') {
      await reply(true);
      await press(t.common.continue);
    }
    await press(t.placement.leave);
    expect(where()).toBe('Placement');
    expect(texts()).toContain(t.placement.resultTitle);
    await press(t.common.close);
    expect(where()).toBe('MainTabs');
  });
});

it('the taught wording these pages lean on is there', () => {
  expect([chrome.congratsTitle, chrome.feedbackCorrect, chrome.exOrderKicker].every(Boolean)).toBe(true);
});
