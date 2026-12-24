import React from 'react';
import { AccessibilityInfo, Alert, StyleSheet, Text, TextInput, TouchableOpacity } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeContext } from '../src/theme/themeContext';
import { lightColors, XP_PER_LESSON_REPLAY, XP_PER_PERFECT_LESSON } from '../src/theme';
import { LanguageProvider } from '../src/i18n/LanguageProvider';
import { lessonTitle, resolveChoices, resolveTypedAnswer, unitTitle } from '../src/i18n/content';
import { STRINGS } from '../src/i18n/strings';
import { Lang } from '../src/i18n/types';
import { ALL_BADGES } from '../src/data/badges';
import { resolveChrome } from '../src/data/chrome';
import { getTrack, TrackId } from '../src/data/tracks';
import { Exercise, Lesson } from '../src/data/types';
import { CM_LESSON_KEY } from '../src/stores/onboardingStore';
import type { LessonRecord } from '../src/stores/progressMigration';
import { useProgressStore, vocabIdsForKurdish } from '../src/stores/progressStore';
import { displayAnswer, normalizeAnswer } from '../src/utils/answers';
import { dayKey } from '../src/utils/dates';
import { lessonXp, maxLessonXp } from '../src/utils/lessonScoring';
import { haptics } from '../src/utils/haptics';
import { playWord } from '../src/utils/sounds';
import { longestWord } from '../src/components/flashcards/textFit';
import LessonScreen from '../src/screens/LessonScreen';
import CelebrationOverlay, { celebrationsFor } from '../src/components/ui/CelebrationOverlay';
import { restoreRun, toDraft } from '../src/components/lesson/draft';
import { missedMeanings, missedWords } from '../src/components/lesson/missed';
import { endingOf, isReviewLesson, RETRY_BELOW, whatNext } from '../src/components/lesson/path';

jest.mock('react-native-reanimated', () => jest.requireActual('react-native-reanimated/mock'));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
// Drawn from hundreds of views each, which is most of the time a screen takes to render here.
jest.mock('../src/components/ui/KurdishDecorations', () => {
  const Nothing = () => null;
  return new Proxy({ __esModule: true }, { get: (target, key) => (key in target ? true : Nothing) });
});
jest.mock('../src/navigation/AppNavigator', () => ({}));
jest.mock('../src/utils/sounds', () => ({ playSound: jest.fn(), playWord: jest.fn(), stopWord: jest.fn() }));
// Every asset is the number 1 here; its name tells one recording from another.
jest.mock('../src/utils/wordAudioFiles', () => ({ WORD_AUDIO: new Proxy({}, { get: (_, clip) => clip }) }));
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
let lang: Lang = 'en';
let spoken: string[];
let alert: jest.SpyInstance;

const root = () => r!.root;
const content = () => getTrack(store().activeTrack).content;
const chrome = () => resolveChrome(getTrack(store().activeTrack).chrome);
const lessonsOf = (track: TrackId): Lesson[] =>
  getTrack(track).content.courses.flatMap((c) => c.units.flatMap((u) => u.lessons));

async function open(lessonId: string, opts: { lang?: Lang; track?: TrackId } = {}) {
  lang = opts.lang ?? 'en';
  store().setActiveTrack(opts.track ?? 'kmr');
  await AsyncStorage.setItem('@ferbun_lang', lang);
  await act(async () => {
    r = create(
      <SafeAreaProvider initialMetrics={metrics}>
        <ThemeContext.Provider value={theme}>
          <LanguageProvider>
            <NavigationContainer ref={nav}>
              <Stack.Navigator>
                <Stack.Screen name="MainTabs" component={Nothing} />
                <Stack.Screen name="Unit" component={Nothing} />
                <Stack.Screen name="Flashcard" component={Nothing} />
                <Stack.Screen name="Lesson" component={LessonScreen as React.ComponentType} />
              </Stack.Navigator>
            </NavigationContainer>
          </LanguageProvider>
        </ThemeContext.Provider>
      </SafeAreaProvider>,
    );
  });
  const { unitId } = content().getLessonById(lessonId)!;
  await act(async () => nav.navigate('Unit', { unitId, courseId: 'c' }));
  await act(async () => nav.navigate('Lesson', { lessonId, unitId }));
}
const close = async () => {
  await act(async () => { r?.unmount(); });
  r = undefined;
};

const pressables = (label: string) =>
  root().findAll((n) => typeof n.props.onPress === 'function' && n.props.accessibilityLabel === label);
const has = (label: string) => pressables(label).length > 0;
const press = async (label: string) => {
  const [control] = pressables(label);
  if (!control) throw new Error(`No control labelled "${label}"`);
  await act(async () => control.props.onPress());
};
const plain = (children: unknown): string =>
  [children].flat(Infinity).map((x: any) => (x == null || typeof x === 'boolean' ? '' : x?.props ? plain(x.props.children) : String(x))).join('');
const texts = () => root().findAll((n) => n.type === Text).map((n) => plain(n.props.children));
const labels = () => root().findAll((n) => typeof n.props.accessibilityLabel === 'string').map((n) => n.props.accessibilityLabel);
const route = () => nav.getCurrentRoute() as { name: string; params: any };

const t = () => STRINGS[lang];
const start = () => press(t().lesson.startPractice);
const goOn = () => press(t().common.continue);

/** The question on screen, or undefined once the lesson is over. */
const question = (): Exercise | undefined =>
  root().findAll((n) => !!n.props.exercise && typeof n.props.onAnswer === 'function')[0]?.props.exercise;

const MISMATCH_MS = 700; // a wrong pair stays red for 650
const wait = (ms: number) => act(async () => { await new Promise((done) => setTimeout(done, ms)); });

/** Taps a tile of the matching board: a word on the left, a meaning on the right. "çay" can be both. */
const tapTile = async (label: string, side: 'word' | 'meaning') => {
  const tiles = root().findAll((n) => n.type === TouchableOpacity && n.props.accessibilityLabel === label);
  await act(async () => tiles.at(side === 'word' ? 0 : -1)!.props.onPress());
};

/** Answers through the controls on screen, the way a learner would. */
async function answer(right: boolean) {
  const ex = question()!;
  switch (ex.type) {
    case 'multiple_choice': {
      const { options, correct } = resolveChoices(ex, lang);
      const wanted = options!.find((o) => (o === correct) === right)!;
      // The right option may show its first meaning alone until it is answered.
      return press(has(wanted) ? wanted : wanted.split(/\s*[,;/]\s*/)[0]);
    }
    case 'true_false': {
      const yes = (ex.correctAnswer === 'True') === right;
      const taught = yes ? chrome().trueLabel : chrome().falseLabel;
      const meaning = yes ? t().exercises.true : t().exercises.false;
      return press(taught ? `${taught}, ${meaning}` : meaning);
    }
    case 'match_pairs': {
      const pairs = ex.pairs!;
      const gloss = (p: (typeof pairs)[number]) => (lang === 'tr' && p.tr) || p.en;
      if (!right) {
        await tapTile(pairs[0].ku, 'word');
        await tapTile(gloss(pairs[1]), 'meaning');
        await wait(MISMATCH_MS);
      }
      for (const pair of pairs) {
        await tapTile(pair.ku, 'word');
        await tapTile(gloss(pair), 'meaning');
      }
      return;
    }
    case 'word_order': {
      const sentence = right ? displayAnswer(ex.correctAnswer) : ex.words![0];
      const wanted = sentence.replace(/[.,!?]/g, '').split(' ').map((w) => w.toLowerCase());
      for (const word of wanted) {
        const tile = root().findAll((n) => typeof n.props.onPress === 'function' && n.props.accessibilityHint === t().exercises.orderAddHint
          && String(n.props.accessibilityLabel).toLowerCase() === word)[0];
        await act(async () => tile.props.onPress());
      }
      return press(t().common.check);
    }
    default: {
      const [field] = root().findAll((n) => n.type === TextInput);
      const typed = right ? displayAnswer(resolveTypedAnswer(ex, lang)) : 'xxxx';
      await act(async () => field.props.onChangeText(typed));
      return press(t().common.check);
    }
  }
}

/** Plays to the end. `miss` says which exercises go wrong the first time they are asked. */
async function play(miss: (ex: Exercise, index: number) => boolean = () => false): Promise<string[]> {
  const asked: string[] = [];
  for (let ex = question(); ex; ex = question()) {
    if (asked.length > 40) throw new Error('The lesson does not end');
    const first = !asked.includes(ex.id);
    asked.push(ex.id);
    await answer(!(first && miss(ex, asked.length - 1)));
    await goOn();
  }
  return asked;
}

const inDeck = (track: TrackId, ku: string, gloss?: string) =>
  vocabIdsForKurdish(ku, getTrack(track).content.vocabulary, gloss).every((id) => !!store().vocabMastery[id]);
const vibrations = () => Object.values(haptics).reduce((n, fn) => n + (fn as jest.Mock).mock.calls.length, 0);
/** No badge left to win, so the result shows without a celebration in front of it. */
const noCelebrations = () => useProgressStore.setState({ earnedBadgeIds: ALL_BADGES.map((b) => b.id) });
const completeAll = (ids: string[], score = 100) =>
  useProgressStore.setState((s) => ({
    lessonProgress: { ...s.lessonProgress, ...Object.fromEntries(ids.map((id) => [id, { completed: true, score, xpEarned: 0 } as LessonRecord])) },
  }));
const idsBefore = (track: TrackId, lessonId: string) => {
  const ids = lessonsOf(track).map((l) => l.id);
  return ids.slice(0, ids.indexOf(lessonId));
};

beforeEach(async () => {
  await AsyncStorage.clear();
  await AsyncStorage.setItem(CM_LESSON_KEY, 'true');
  await store().resetProgress();
  store().setActiveTrack('kmr');
  jest.clearAllMocks();
  spoken = [];
  jest.spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions').mockImplementation((text) => { spoken.push(text); });
  jest.spyOn(console, 'log').mockImplementation(() => {});
  alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
});
afterEach(async () => {
  await close();
  jest.restoreAllMocks();
});

it('a new word can be heard before the exercises, and a phrase has no button', async () => {
  await open('l1_1');
  const cards = content().getLessonTeachCards('l1_1');
  const recordingOf = (card: (typeof cards)[number]) => {
    const [id] = vocabIdsForKurdish(card.ku, content().vocabulary, card.en);
    return id === undefined ? undefined : content().getRecording(id);
  };
  const recorded = cards.filter(recordingOf);
  expect(recorded.length).toBeGreaterThan(0);
  expect(recorded.length).toBeLessThan(cards.length);
  expect(cards.filter((card) => has(t().vocab.listen(card.ku)))).toEqual(recorded);
  await press(t().vocab.listen(recorded[0].ku));
  expect(playWord).toHaveBeenCalledWith(recordingOf(recorded[0])!.clip);
  // The text of the card stays one element to a screen reader, with the button beside it.
  const [spokenText] = root().findAll((n) => n.props.accessible === true && String(n.props.accessibilityLabel).startsWith(`${recorded[0].ku}, `));
  expect(spokenText.findAll((n) => typeof n.props.onPress === 'function')).toEqual([]);
});

it('with large text a new word is not split beside its listen button', async () => {
  const fontScale = 2.143;
  jest.spyOn(jest.requireActual('react-native'), 'useWindowDimensions').mockReturnValue({ width: 375, height: 667, fontScale, scale: 2 });
  await open('l1_1');
  const words = content().getLessonTeachCards('l1_1').map((card) => card.ku).filter((ku) => has(t().vocab.listen(ku)));
  // The card's inner width without the button and the gap beside it.
  const room = 375 - 4 * 24 - 2 - 44 - 8;
  const widths = words.map((ku) => {
    const [text] = root().findAll((n) => n.type === Text && n.props.children === ku);
    return longestWord(ku) * StyleSheet.flatten(text.props.style).fontSize * fontScale;
  });
  expect(widths.length).toBeGreaterThan(0);
  expect(widths.filter((width) => width > room)).toEqual([]);
});

describe('a whole lesson', () => {
  it('with everything right ends at 100%, pays the full XP and offers the next lesson', async () => {
    noCelebrations();
    await open('l1_1');
    const total = content().getExercisesForLesson('l1_1').length;
    await start();
    const asked = await play();
    expect(asked).toHaveLength(total);
    expect(store().lessonProgress.l1_1).toMatchObject({ completed: true, score: 100, xpEarned: maxLessonXp(total) });
    expect(store().totalXp).toBe(maxLessonXp(total));
    expect(texts()).toEqual(expect.arrayContaining(['100%', `${total}/${total}`, `+${maxLessonXp(total)}`]));
    if (maxLessonXp(total) > XP_PER_PERFECT_LESSON) {
      expect(texts()).toContain(en.lesson.bonusXp(maxLessonXp(total) - XP_PER_PERFECT_LESSON));
    }
    content().getLessonTeachCards('l1_1').forEach((card) => expect(inDeck('kmr', card.ku, card.en)).toBe(true));
    const next = content().getLessonById('l1_2')!;
    await press(en.lesson.nextLesson(lessonTitle(next, 'en')));
    expect(route()).toMatchObject({ name: 'Lesson', params: { lessonId: 'l1_2', unitId: 'u1' } });
    // It replaced the finished lesson: going back leads to the unit.
    await act(async () => nav.goBack());
    expect(route().name).toBe('Unit');
  });

  it('with one mistake asks that exercise again at the end and lists it', async () => {
    noCelebrations();
    await open('l1_1');
    const exercises = content().getOrderedExercisesForLesson('l1_1');
    await start();
    const asked = await play((_, i) => i === 1);
    expect(asked).toEqual([...exercises.map((e) => e.id), exercises[1].id]);
    const score = Math.round(((exercises.length - 1) / exercises.length) * 100);
    expect(store().lessonProgress.l1_1).toMatchObject({ completed: true, score });
    expect(texts()).toContain(en.lesson.mistakesTitle);
    expect(texts()).toContain(`${exercises.length - 1}/${exercises.length}`);
    expect(texts().join('\n')).not.toContain('bonus XP');
  });

  it('says so when more was missed than known, and leads back into the same lesson', async () => {
    noCelebrations();
    await open('l1_1', { lang: 'tr' });
    await start();
    await play(() => true);
    expect(texts()).toContain('%0');
    expect(has(tr.lesson.nextLesson(lessonTitle(content().getLessonById('l1_2')!, 'tr')))).toBe(false);
    await press(tr.lesson.tryAgain);
    expect(route()).toMatchObject({ name: 'Lesson', params: { lessonId: 'l1_1' } });
    expect(texts()).toContain(tr.lesson.recallTitle); // from the start, as a replay
  });

  it.each([['kmr', 'en', false], ['kmr', 'tr', true], ['ckb', 'en', true], ['ckb', 'tr', false]] as const)(
    'can be played to the end in every %s lesson (%s, everything missed first: %s)',
    async (track, language, missAll) => {
      for (const lesson of lessonsOf(track)) {
        await store().resetProgress();
        noCelebrations();
        await open(lesson.id, { track, lang: language });
        const ids = content().getOrderedExercisesForLesson(lesson.id).map((e) => e.id);
        await start();
        const asked = await play((ex) => missAll && ex.type !== 'match_pairs');
        expect([lesson.id, new Set(asked)]).toEqual([lesson.id, new Set(ids)]);
        const matches = content().getExercisesForLesson(lesson.id).filter((e) => e.type === 'match_pairs').length;
        expect([lesson.id, store().lessonProgress[lesson.id]?.score]).toEqual([lesson.id, missAll ? Math.round((matches / ids.length) * 100) : 100]);
        await close();
      }
    },
    55000,
  );
});

describe('leaving a lesson', () => {
  const quit = () => press(en.lesson.closeLessonA11y);
  const saved = async () => JSON.parse((await AsyncStorage.getItem('@ferbun_progress'))!);
  /** What a phone that closed the app finds at the next start. */
  const relaunch = async () => {
    await close();
    useProgressStore.setState({ ...useProgressStore.getInitialState() });
    await act(async () => store().loadFromStorage());
  };

  it('keeps the words missed so far for review, and nothing else', async () => {
    await open('l1_1');
    await start();
    // Up to the first miss that is about a word of the vocabulary.
    await answer(false);
    expect(Object.keys(store().vocabMastery).length).toBeGreaterThan(0); // before leaving, so a closed app keeps it too
    const deck = store().vocabMastery;
    await goOn();
    await quit();
    expect(alert).not.toHaveBeenCalled(); // nothing is lost, so there is nothing to ask
    expect(route().name).toBe('Unit');
    expect(store().vocabMastery).toEqual(deck);
    expect(store()).toMatchObject({ totalXp: 0, streakCount: 0, dailyXp: 0, lessonProgress: {}, earnedBadgeIds: [] });
    expect(Object.keys((await saved()).tracks.kmr.vocabMastery)).toContain(Object.keys(deck)[0]);
  });

  it('before the first answer leaves nothing to go on with', async () => {
    await open('l1_1');
    await start();
    await quit();
    expect(store().lessonDrafts).toEqual({});
    await close();
    await open('l1_1');
    expect(texts()).not.toContain(en.lesson.resumeTitle);
    expect(has(en.lesson.startPractice)).toBe(true);
  });

  it.each([['kmr', 'l1_1', 'en'], ['ckb', 'ckb-l1_1', 'tr']] as const)(
    'goes on in %s where it stopped, after the app was closed too, and ends as if it had not',
    async (track, id, language) => {
      noCelebrations();
      await open(id, { track, lang: language });
      const exercises = content().getOrderedExercisesForLesson(id);
      const total = exercises.length;
      await start();
      await answer(true);
      await goOn();
      await answer(false);
      const deck = store().vocabMastery;
      await relaunch(); // with the verdict still on screen
      await open(id, { track, lang: language });
      expect(texts()).toEqual(expect.arrayContaining([t().lesson.resumeTitle, t().lesson.resumeSub(3, total + 1)]));
      await press(t().common.continue);
      expect(texts()).toContain(`3/${total + 1}`);
      const asked = await play();
      expect(asked).toEqual([...exercises.slice(2), exercises[1]].map((e) => e.id));
      const score = Math.round(((total - 1) / total) * 100);
      expect(store().lessonProgress[id]).toMatchObject({ completed: true, score });
      expect(store().totalXp).toBe(lessonXp(score, total - 2));
      expect(texts()).toContain(t().lesson.mistakesTitle);
      for (const word of Object.keys(deck)) expect(store().vocabMastery[word]).toEqual(deck[word]);
      expect(store().lessonDrafts).toEqual({});
      expect((await saved()).tracks[track].lessonDrafts).toEqual({});
    },
  );

  it('keeps the bar, the count and the run of right answers', async () => {
    await open('l1_1');
    await start();
    for (let i = 0; i < 3; i++) {
      await answer(true);
      await goOn();
    }
    const bar = () => root().findAll((n) => n.props.accessibilityRole === 'progressbar')[0].props.accessibilityValue;
    const before = bar();
    expect(labels()).toContain(en.lesson.comboKicker(3));
    await quit();
    await close();
    await open('l1_1');
    await press(en.common.continue);
    expect(bar()).toEqual(before);
    expect(labels()).toContain(en.lesson.comboKicker(3));
  });

  it('starts over on request, with the words of the lesson first', async () => {
    await open('l1_1');
    const total = content().getExercisesForLesson('l1_1').length;
    await start();
    await answer(false);
    await quit();
    await close();
    await open('l1_1');
    await press(en.lesson.startOver);
    expect(store().lessonDrafts).toEqual({});
    await start();
    expect(texts()).toContain(`1/${total}`);
    await play();
    expect(store().lessonProgress.l1_1.score).toBe(100);
  });

  it('asks the last question again when it was left before the result', async () => {
    noCelebrations();
    await open('l1_1');
    const exercises = content().getOrderedExercisesForLesson('l1_1');
    const total = exercises.length;
    await start();
    for (let i = 0; i < total; i++) {
      if (i > 0) await goOn();
      await answer(true);
    }
    await quit();
    expect(store().lessonProgress).toEqual({});
    await close();
    await open('l1_1');
    expect(texts()).toContain(en.lesson.resumeSub(total, total));
    await press(en.common.continue);
    expect(await play()).toEqual([exercises.at(-1)!.id]);
    expect(store().lessonProgress.l1_1).toMatchObject({ score: 100, xpEarned: maxLessonXp(total) });
  });

  it('keeps which pairs of a matching board went wrong', () => {
    const exercises = getTrack('kmr').content.getOrderedExercisesForLesson('l1_1');
    const board = lessonsOf('kmr').flatMap((l) => getTrack('kmr').content.getExercisesForLesson(l.id)).find((e) => e.type === 'match_pairs')!;
    const all = [board, ...exercises];
    const run = { queue: all, index: 1, missed: [{ exercise: board, pairs: [board.pairs![1]] }], combo: 0, maxCombo: 0 };
    expect(restoreRun(JSON.parse(JSON.stringify(toDraft(run))), all)).toEqual(run);
  });

  it('does not count a miss again when the lesson is finished on a later day', async () => {
    noCelebrations();
    await open('l1_1');
    await start();
    await answer(false);
    const [id] = Object.keys(store().vocabMastery);
    // Reviewed and known since, on the way to the rest of the lesson.
    const known = { vocabId: id, masteryLevel: 3, nextReviewAt: '2099-01-01T00:00:00.000Z', creditDay: '2020-01-01' };
    useProgressStore.setState((s) => ({ vocabMastery: { ...s.vocabMastery, [id]: known } }));
    await goOn();
    await play();
    expect(store().vocabMastery[id]).toEqual(known);
  });

  it('is forgotten when the exercises have changed since', () => {
    const exercises = getTrack('kmr').content.getOrderedExercisesForLesson('l1_1');
    const [a, b] = exercises;
    const run = { queue: [...exercises, a], index: 2, missed: [{ exercise: a }], combo: 1, maxCombo: 1 };
    const draft = toDraft(run);
    expect(restoreRun(draft, exercises)).toEqual(run);
    expect(restoreRun(undefined, exercises)).toBeUndefined();
    expect(restoreRun(draft, exercises.slice(1))).toBeUndefined();
    expect(restoreRun(draft, [...exercises, { ...a, id: 'new' }])).toBeUndefined();
    expect(restoreRun(draft, exercises.map((e) => (e === b ? { ...e, id: 'new' } : e)))).toBeUndefined();
    expect(restoreRun({ ...draft, index: 0 }, exercises)).toBeUndefined();
    expect(restoreRun({ ...draft, index: draft.queue.length }, exercises)).toBeUndefined();
    expect(restoreRun({ ...draft, queue: [...draft.queue, b.id] }, exercises)).toBeUndefined();
  });

  it('counts a missed word once, however often it is reported on the same day', () => {
    const [id] = vocabIdsForKurdish('silav');
    const learned = { vocabId: id, masteryLevel: 3, nextReviewAt: '2099-01-01T00:00:00.000Z', creditDay: '2020-01-01' };
    useProgressStore.setState({ vocabMastery: { [id]: learned } });
    store().noteMissedWords(['silav']);
    expect(store().vocabMastery[id]).toMatchObject({ masteryLevel: 2, creditDay: '2020-01-01' });
    store().noteMissedWords(['silav']);
    store().completeLesson('l1_1', 80, 9, 3, { taught: ['silav'], missed: ['silav'] });
    expect(store().vocabMastery[id].masteryLevel).toBe(2);
    store().noteMissedWords([]);
    expect(Object.keys(store().vocabMastery)).toEqual([id]);
  });
});

describe('a replay', () => {
  it('hides the words until they are asked for, and says why it pays little or nothing', async () => {
    noCelebrations();
    const total = content().getExercisesForLesson('l1_1').length;
    await open('l1_1');
    await start();
    await play();
    await close();
    const earned = store().totalXp;

    await open('l1_1');
    const [card] = content().getLessonTeachCards('l1_1');
    expect(texts()).toContain(en.lesson.recallTitle);
    expect(texts()).not.toContain(en.lesson.newWords);
    expect(texts()).not.toContain(card.ku);
    await press(en.lesson.showWords);
    expect(texts()).toContain(card.ku);
    expect(has(en.lesson.showWords)).toBe(false);
    await start();
    await play();
    const practice = store().totalXp - earned;
    expect([0, XP_PER_LESSON_REPLAY]).toContain(practice);
    await close();

    await open('l1_1');
    await start();
    await play();
    expect(store().totalXp).toBe(earned + practice); // practice pays once a day
    expect(store().lessonProgress.l1_1.xpEarned).toBe(maxLessonXp(total));
    expect(texts()).toContain(en.lesson.replayAllEarned);
    expect(texts()).not.toContain(en.lesson.replayXpHint);
  }, 20000);

  it('with a best score of 100% from when the lesson was shorter names a way to the rest of the XP that works', async () => {
    noCelebrations();
    const left = 2;
    const full = maxLessonXp(content().getExercisesForLesson('l1_1').length);
    const record = { lessonId: 'l1_1', completed: true, score: 100, xpEarned: full - left, practisedOn: dayKey() };
    useProgressStore.setState({ lessonProgress: { l1_1: record } });
    await open('l1_1', { lang: 'tr' });
    await start();
    await play((_, i) => i === 0);
    expect(store().totalXp).toBe(0);
    expect(texts()).toContain(tr.lesson.replayXpHint);
    await close();
    await open('l1_1', { lang: 'tr' });
    await start();
    await play();
    expect(store().totalXp).toBe(left);
  });

  it('is told to make no mistakes, because a better score alone can pay nothing', () => {
    const total = content().getExercisesForLesson('l1_1').length;
    const scores = Array.from({ length: total }, (_, right) => Math.round((right / total) * 100));
    // Two of these scores are worth the same XP, so beating one with the other adds none.
    expect(new Set(scores.map((score) => lessonXp(score, 0))).size).toBeLessThan(scores.length);
    for (const score of scores) {
      const record = { lessonId: 'l1_1', completed: true, score, xpEarned: lessonXp(score, 0), practisedOn: dayKey() };
      useProgressStore.setState({ lessonProgress: { l1_1: record } });
      const { xpAwarded, xpLeft } = store().completeLesson('l1_1', 0, lessonXp(0, 0), 0);
      expect([score, xpAwarded, xpLeft > 0]).toEqual([score, 0, true]);
      expect(store().completeLesson('l1_1', 100, maxLessonXp(total), total).xpAwarded).toBe(xpLeft);
    }
    expect(en.lesson.replayXpHint).not.toMatch(/score/i);
    expect(tr.lesson.replayXpHint).not.toMatch(/skor/i);
  });
});

describe('the end of a unit and of the course', () => {
  it('names the finished unit and leads to the next one', async () => {
    noCelebrations();
    completeAll(['l1_1', 'l1_2', 'l1_3']);
    await open('l1_4');
    await start();
    await play();
    const [u1, u2] = content().courses[0].units;
    expect(texts()).toContain(en.lesson.unitComplete);
    expect(texts()).toContain(en.lesson.unitCompleteSub(unitTitle(u1, 'en')));
    expect(spoken.some((s) => s.startsWith(en.lesson.unitComplete))).toBe(true);
    await press(en.lesson.nextUnit(unitTitle(u2, 'en')));
    expect(route()).toMatchObject({ name: 'Unit', params: { unitId: u2.id } });
    await act(async () => nav.goBack());
    expect(route().name).toBe('MainTabs');
  });

  it('finds the unit for a lesson that was opened without it', async () => {
    noCelebrations();
    await open('l1_1');
    await act(async () => nav.reset({ index: 1, routes: [{ name: 'MainTabs' }, { name: 'Lesson', params: { lessonId: 'l1_1', unitId: 'u1' } }] }));
    await start();
    await play();
    await press(en.lesson.backToUnit);
    expect(route()).toMatchObject({ name: 'Unit', params: { unitId: 'u1' } });
    await act(async () => nav.goBack());
    expect(route().name).toBe('MainTabs');
  });

  it('celebrates the unit once: a replay only keeps the link', async () => {
    noCelebrations();
    completeAll(['l1_1', 'l1_2', 'l1_3', 'l1_4']);
    await open('l1_4');
    await start();
    await play();
    expect(texts()).toContain(en.lesson.complete);
    expect(texts()).not.toContain(en.lesson.unitComplete);
    expect(has(en.lesson.nextUnit(unitTitle(content().courses[0].units[1], 'en')))).toBe(true);
    await press(en.lesson.backToUnit);
    expect(route()).toMatchObject({ name: 'Unit', params: { unitId: 'u1' } });
  });

  it.each(['kmr', 'ckb'] as const)('says the %s course is complete and points to review', async (track) => {
    noCelebrations();
    const last = lessonsOf(track).at(-1)!;
    store().setActiveTrack(track);
    completeAll(idsBefore(track, last.id));
    await open(last.id, { track, lang: 'tr' });
    await start();
    await play();
    expect(texts()).toEqual(expect.arrayContaining([tr.lesson.courseComplete, tr.lesson.courseCompleteSub]));
    await press(tr.review.title);
    expect(route()).toMatchObject({ name: 'Flashcard', params: { mode: 'review' } });
  });

  it.each([
    ['l1_4', 'unitComplete'],
    ['l16_5', 'courseComplete'],
  ] as const)('comes with the run that passes %s when an earlier one failed', async (id, headline) => {
    noCelebrations();
    completeAll(idsBefore('kmr', id));
    await open(id);
    await start();
    await play(() => true);
    expect(store().lessonProgress[id]).toMatchObject({ completed: true, score: 0 });
    expect(texts()).not.toContain(en.lesson[headline]);
    await press(en.lesson.tryAgain);
    await start();
    await play();
    expect(texts()).toContain(en.lesson[headline]);
    expect(spoken.some((s) => s.startsWith(en.lesson[headline]))).toBe(true);
  }, 20000);

  it('is said once, and the course is not over again when an early lesson is made up for', () => {
    const { courses } = getTrack('kmr').content;
    const all = { kind: 'courseDone' as const };
    const next = whatNext('l1_4', (id) => idsBefore('kmr', 'l2_1').includes(id), courses);
    const done = (score: number) => ({ lessonId: 'x', completed: true, score });
    const skipped = { lessonId: 'x', completed: false, score: 0, skipped: true };
    const last = lessonsOf('kmr').at(-1)!.id;

    expect(endingOf('l1_4', RETRY_BELOW, undefined, next, courses)).toBe('unit');
    expect(endingOf('l1_4', RETRY_BELOW - 1, undefined, next, courses)).toBeNull();
    expect(endingOf('l1_4', 100, done(RETRY_BELOW - 1), next, courses)).toBe('unit');
    expect(endingOf('l1_4', 100, done(RETRY_BELOW), next, courses)).toBeNull();
    expect(endingOf('l1_1', 100, undefined, whatNext('l1_1', () => false, courses), courses)).toBeNull();

    expect(endingOf(last, 100, undefined, all, courses)).toBe('courseDone');
    expect(endingOf(last, 100, done(0), all, courses)).toBe('courseDone');
    // The one lesson that was still missing ends the course wherever it stands.
    expect(endingOf('l1_4', 100, undefined, all, courses)).toBe('courseDone');
    expect(endingOf('l1_4', 100, done(0), all, courses)).toBe('unit');
    expect(endingOf('l1_4', 100, skipped, all, courses)).toBe('unit');
  });

  it('goes to the lesson that is still open when a learner fills in a skipped one', () => {
    const { courses } = getTrack('kmr').content;
    const passed = new Set(idsBefore('kmr', 'l4_2'));
    expect(whatNext('l1_4', (id) => passed.has(id), courses)).toMatchObject({ kind: 'unit', unit: { id: 'u4' } });
    expect(whatNext('l1_1', (id) => passed.has(id), courses)).toMatchObject({ kind: 'lesson', lesson: { id: 'l1_2' } });
  });
});

describe('the words before the exercises', () => {
  it('are called new only when none of them was taught before', async () => {
    await open('l1_1');
    expect(texts()).toContain(en.lesson.newWords);
    expect(texts()).not.toContain(en.lesson.seenBefore);
    const [card] = content().getLessonTeachCards('l1_1');
    expect(labels()).toContain(`${card.ku}, ${card.en}`);
    await close();

    // The same lesson for a learner who has one of its words in the deck already.
    store().noteMissedWords([{ ku: card.ku, gloss: card.en }]);
    await open('l1_1');
    expect(texts()).toContain(en.lesson.lessonWords);
    expect(texts()).not.toContain(en.lesson.newWords);
    expect(texts().filter((x) => x === en.lesson.seenBefore)).toHaveLength(1);
    expect(labels()).toContain(`${card.ku}, ${card.en}. ${en.lesson.seenBefore}`);
  });

  it('stay hidden in a review lesson, which is not called new words', async () => {
    completeAll(idsBefore('kmr', 'l2_4'));
    await open('l2_4');
    expect(texts()).toEqual(expect.arrayContaining([en.review.kicker, en.lesson.recallTitle]));
    expect(texts()).not.toContain(en.lesson.newWords);
    content().getLessonTeachCards('l2_4').forEach((card) => expect(texts()).not.toContain(card.ku));
    await press(en.lesson.showWords);
    content().getLessonTeachCards('l2_4').forEach((card) => expect(texts()).toContain(card.ku));
  });

  it.each([['kmr', 'l2_4'], ['ckb', 'ckb-l2_4']] as const)('are taught first in a %s review lesson when the learner has not met them', async (track, id) => {
    store().setActiveTrack(track);
    const cards = content().getLessonTeachCards(id, 'en');
    const isWord = (card: (typeof cards)[number]) => vocabIdsForKurdish(card.ku, content().vocabulary, card.en).length > 0;
    // One word is known from the deck; the lessons before were never done.
    const known = cards.find(isWord)!;
    store().noteMissedWords([{ ku: known.ku, gloss: known.en }]);
    const fresh = cards.filter((card) => card !== known && isWord(card));
    expect(fresh.length).toBeGreaterThan(0);
    await open(id, { track });
    expect(texts()).toContain(en.lesson.newWords);
    fresh.forEach((card) => expect(texts()).toContain(card.ku));
    cards.filter((card) => !fresh.includes(card)).forEach((card) => expect(texts()).not.toContain(card.ku));
    await press(en.lesson.showWords);
    cards.forEach((card) => expect(texts()).toContain(card.ku));
  });

  it('stand under a lesson title that is never cut', async () => {
    await open('l12_5', { lang: 'tr' });
    const title = lessonTitle(content().getLessonById('l12_5')!, 'tr');
    const [header] = root().findAll((n) => n.type === Text && plain(n.props.children) === title);
    expect(header.props.numberOfLines).toBeUndefined();
  });

  it('knows every review lesson by its taught title, in both tracks', () => {
    for (const track of ['kmr', 'ckb'] as const) {
      for (const lesson of lessonsOf(track)) expect([lesson.id, isReviewLesson(lesson)]).toEqual([lesson.id, /^Review\b/.test(lesson.title)]);
    }
  });

  it('show the everyday Sorani script, the note on the letters and the review label', async () => {
    const content = getTrack('ckb').content;
    const { getLessonTeachCards } = content;
    const first = (test: (card: ReturnType<typeof getLessonTeachCards>[number]) => unknown) =>
      lessonsOf('ckb').filter((l) => !isReviewLesson(l)).flatMap((l) => getLessonTeachCards(l.id, 'en').map((card) => ({ id: l.id, card }))).find(({ card }) => test(card));
    const written = first((card) => card.arab)!;
    await open(written.id, { track: 'ckb' });
    const [arab] = root().findAll((n) => n.type === Text && plain(n.props.children) === written.card.arab);
    expect(StyleSheet.flatten(arab.props.style).writingDirection).toBe('rtl');
    await close();
    const noted = first((card) => card.note)!;
    await open(noted.id, { track: 'ckb' });
    expect(texts()).toContain(noted.card.note);
    expect(texts()).not.toContain(en.vocab.awaitingReview);
    await close();
    // No word waits for a speaker now, so the label is shown on one marked here.
    const marked = jest.spyOn(content, 'getLessonTeachCards').mockImplementation((id, lang) => getLessonTeachCards(id, lang).map((card) => ({ ...card, awaitingReview: true })));
    await open(written.id, { track: 'ckb' });
    expect(texts()).toContain(en.vocab.awaitingReview);
    await close();
    marked.mockRestore();
  });
});

describe('answers', () => {
  const lessonWith = (track: TrackId, type: Exercise['type'], test: (ex: Exercise) => unknown = () => true) => {
    const { getOrderedExercisesForLesson } = getTrack(track).content;
    return lessonsOf(track).find((l) => getOrderedExercisesForLesson(l.id).some((ex) => ex.type === type && test(ex)))!;
  };
  /** Answers right until an exercise like this is on screen. */
  const reach = async (test: (ex: Exercise) => unknown) => {
    while (!test(question()!)) { await answer(true); await goOn(); }
    return question()!;
  };

  it('builds a sentence from tiles in a word order exercise', async () => {
    const lesson = lessonWith('kmr', 'word_order');
    await open(lesson.id);
    await start();
    const ex = await reach((e) => e.type === 'word_order');
    await answer(false);
    expect(texts()).toContain(displayAnswer(ex.correctAnswer)); // the answer in the sheet
    await goOn();
    expect(await play()).toContain(ex.id);
    expect(store().lessonProgress[lesson.id].completed).toBe(true);
  });

  it('takes "I don\'t know" as a miss without a verdict, and asks again', async () => {
    const lesson = lessonWith('kmr', 'translation');
    await open(lesson.id);
    await start();
    const ex = await reach((e) => e.type === 'translation');
    await press(en.exercises.dontKnow);
    const shown = displayAnswer(resolveTypedAnswer(ex, 'en'));
    expect(texts()).toContain(shown);
    expect(texts()).not.toContain(en.feedback.wrong.toUpperCase());
    expect(spoken.at(-1)).toContain(`${en.feedback.gaveUp}. ${en.feedback.answerA11y(shown)}`);
    await goOn();
    expect((await play()).at(-1)).toBe(ex.id);
    expect(store().lessonProgress[lesson.id].score).toBeLessThan(100);
  });

  it('counts a mismatched pair as a miss of that word only, and does not ask the board again', async () => {
    noCelebrations();
    const lesson = lessonWith('ckb', 'match_pairs');
    await open(lesson.id, { track: 'ckb' });
    await start();
    const ex = await reach((e) => e.type === 'match_pairs');
    const before = new Set(Object.keys(store().vocabMastery));
    await answer(false);
    const [slip, other] = ex.pairs!;
    expect(texts()).toContain(en.feedback.lookAgain);
    expect(texts()).toContain(`${slip.ku} = ${slip.en}`);
    const added = Object.keys(store().vocabMastery).filter((id) => !before.has(id));
    expect(added.sort()).toEqual(vocabIdsForKurdish(slip.ku, content().vocabulary, slip.en).sort());
    expect(texts().join('\n')).not.toContain(`${other.ku} = ${other.en}`);
    await goOn();
    const rest = await play();
    expect(rest).not.toContain(ex.id);
    const total = content().getExercisesForLesson(lesson.id).length;
    expect(store().lessonProgress[lesson.id].score).toBe(Math.round(((total - 1) / total) * 100));
    expect(labels()).toContain(`${slip.ku}, ${slip.en}`); // on the list at the end
  });

  it('explains a spelling that was accepted, and one letter that was not', async () => {
    const accented = (ex: Exercise) => /[şçêîû]/.test(displayAnswer(resolveTypedAnswer(ex, 'en')));
    const lesson = lessonWith('kmr', 'writing', accented);
    await open(lesson.id);
    await start();
    const ex = await reach((e) => e.type === 'writing' && accented(e));
    const right = displayAnswer(resolveTypedAnswer(ex, 'en'));
    const bare = right.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const [field] = root().findAll((n) => n.type === TextInput);
    await act(async () => field.props.onChangeText(bare));
    await press(en.common.check);
    const shown = texts();
    if (shown.includes(en.lesson.spellingHint)) expect(spoken.at(-1)).toContain(right);
    else expect(shown).toContain(right); // the plain form is another word, so the answer is given
    await close();

    const doubled = (e: Exercise) => /ll/.test(displayAnswer(resolveTypedAnswer(e, 'en')));
    const sorani = lessonWith('ckb', 'writing', doubled);
    await open(sorani.id, { track: 'ckb' });
    await start();
    const ck = await reach((e) => e.type === 'writing' && doubled(e));
    const word = displayAnswer(resolveTypedAnswer(ck, 'en'));
    const [input] = root().findAll((n) => n.type === TextInput);
    await act(async () => input.props.onChangeText(word.replace('ll', 'l')));
    await press(en.common.check);
    expect(texts()).toEqual(expect.arrayContaining([word, en.lesson.digraphHint]));
    expect(spoken.at(-1)).toContain(en.lesson.digraphHint);
  });

  it('praises three in a row, and a retry does not build a run', async () => {
    noCelebrations();
    await open('l1_1');
    await start();
    await answer(false);
    await goOn();
    for (let i = 0; i < 3; i++) { await answer(true); if (i < 2) await goOn(); }
    expect(texts().some((x) => x.includes(en.lesson.comboKicker(3)))).toBe(true);
    await goOn();
    await play();
    const total = content().getExercisesForLesson('l1_1').length;
    expect(store().maxComboEver).toBe(total - 1);
  });

  it('says once that a run has ended, however often the retry round goes wrong', async () => {
    noCelebrations();
    await open('l1_1');
    await start();
    await answer(false);
    await goOn();
    const total = content().getExercisesForLesson('l1_1').length;
    for (let i = 1; i < total; i++) { await answer(true); await goOn(); }
    const ended = en.lesson.comboBroke(total - 1);
    await answer(false);
    expect(texts()).toContain(ended);
    await goOn();
    await answer(false);
    expect(texts()).not.toContain(ended);
    expect(texts().join('\n')).not.toContain(en.lesson.comboBroke(0));
  });

  it('shows the right spelling above the praise, which large text would push it under', async () => {
    noCelebrations();
    await open('l1_1');
    await start();
    let run = 1;
    for (; question()!.type !== 'writing'; run++) { await answer(true); await goOn(); }
    const [field] = root().findAll((n) => n.type === TextInput);
    await act(async () => field.props.onChangeText('rojbas'));
    await press(en.common.check);
    const shown = texts();
    const spelling = shown.findIndex((x) => x.includes(en.lesson.spellingHint));
    const praise = shown.findIndex((x) => x.includes(en.lesson.comboKicker(run)));
    expect(spelling).toBeGreaterThan(-1);
    expect(praise).toBeGreaterThan(spelling);
  });

  it('vibrates once for each tap', async () => {
    noCelebrations();
    await open('l1_1');
    const once = async (tap: () => Promise<unknown>) => {
      const before = vibrations();
      await tap();
      expect(vibrations() - before).toBe(1);
    };
    await once(start);
    while (question()) {
      // Tiles are several taps to one answer.
      if (['match_pairs', 'word_order'].includes(question()!.type)) await answer(true);
      else await once(() => answer(true));
      await once(goOn);
    }
  });
});

describe('the list of what to look at again', () => {
  const find = (track: TrackId, id: string) =>
    lessonsOf(track).flatMap((l) => getTrack(track).content.getExercisesForLesson(l.id)).find((ex) => ex.id === id)!;

  it.each([
    ['mt9', 'How are you? (plural or polite)', 'Nasılsınız?'],
    ['mt16', 'Where are you from? (plural or polite)', 'Nerelisiniz?'],
    ['mt30', 'goodbye (when you leave)', 'hoşça kal'],
    ['mt22', 'What is her name?', 'Onun adı ne?'],
    ['pf29', 'I will go home.', 'Eve gideceğim.'],
  ])('gives the meaning of %s and not its question', (id, inEnglish, inTurkish) => {
    const { vocabulary } = getTrack('kmr').content;
    const missed = { exercise: find('kmr', id) };
    const ku = displayAnswer(missed.exercise.correctAnswer);
    expect(missedMeanings([missed], 'en', vocabulary)).toEqual([{ ku, gloss: inEnglish }]);
    expect(missedMeanings([missed], 'tr', vocabulary)).toEqual([{ ku, gloss: inTurkish }]);
    // The deck gets the same words as before.
    for (const word of missedWords(missed, 'en', vocabulary)) {
      expect(vocabIdsForKurdish(word.ku, vocabulary, word.gloss)).toEqual(vocabIdsForKurdish(ku, vocabulary));
    }
  });

  it('regression: a missed blank adds the word it asks for, not another word spelled like it', () => {
    const { vocabulary } = getTrack('kmr').content;
    for (const lang of ['en', 'tr'] as const) {
      const [word] = missedWords({ exercise: find('kmr', 'aq11') }, lang, vocabulary); // Kitêb li ____ ye?
      const ids = vocabIdsForKurdish(word.ku, vocabulary, word.gloss);
      expect(ids.map((id) => vocabulary.find((w) => w.id === id)!.wordEn)).toEqual(['where?']);
    }
  });

  it('gives the answer to the question that was asked, where the two languages ask different ones', () => {
    const { vocabulary } = getTrack('kmr').content;
    const answer = (lang: 'en' | 'tr') => missedMeanings([{ exercise: find('kmr', 'al2') }], lang, vocabulary)[0].ku;
    expect(answer('en')).toBe('ç ê î ş û');
    expect(answer('tr')).toBe('ê î û q w x');
  });

  it.each(['kmr', 'ckb'] as const)('never asks a %s question again where a card has the answer', (track) => {
    const { vocabulary, getExercisesForLesson } = getTrack(track).content;
    for (const lesson of lessonsOf(track)) {
      for (const exercise of getExercisesForLesson(lesson.id).filter((ex) => ex.teach)) {
        for (const { ku, gloss } of missedMeanings([{ exercise }], 'en', vocabulary)) {
          const card = exercise.teach!.find((c) => normalizeAnswer(c.ku) === normalizeAnswer(ku));
          if (card && gloss === exercise.questionEn) expect([exercise.id, gloss]).toEqual([exercise.id, card.en]);
        }
      }
    }
  });
});

describe('celebrations', () => {
  const spark = { min: 3, max: 6, label: 'Spark' as const };

  it('shows a streak tier and its badge as one, and badges won together as one', () => {
    const base = { leveledUp: false, newLevel: 2, streakMilestone: null, newBadgeIds: [] as string[] };
    expect(celebrationsFor(base)).toEqual([]);
    expect(celebrationsFor({ ...base, streakMilestone: spark as any, newBadgeIds: ['streak_3'] }))
      .toEqual([{ kind: 'streak', tier: spark, badgeId: 'streak_3' }]);
    const [a, b] = ALL_BADGES.filter((x) => !x.id.startsWith('streak_')).map((x) => x.id);
    expect(celebrationsFor({ ...base, leveledUp: true, streakMilestone: spark as any, newBadgeIds: [a, 'streak_3', b] })).toEqual([
      { kind: 'streak', tier: spark, badgeId: 'streak_3' },
      { kind: 'level', level: 2 },
      { kind: 'badge', badgeId: a, more: [b] },
    ]);
  });

  it('stands before the result, which follows when it is dismissed', async () => {
    await open('l1_1');
    await start();
    await play();
    expect(root().findAll((n) => n.type === CelebrationOverlay)).toHaveLength(1);
    expect(texts()).not.toContain(en.lesson.scoreLabel);
    await wait(550); // a tap meant for the last question must not close it
    const go = chrome().continueCta ? `${chrome().continueCta}, ${en.common.continue}` : en.common.continue;
    await press(go);
    expect(root().findAll((n) => n.type === CelebrationOverlay)).toHaveLength(0);
    expect(texts()).toContain(en.lesson.scoreLabel);
  });
});

it('says so when a lesson does not exist', async () => {
  await open('l1_1');
  await act(async () => nav.navigate('Lesson', { lessonId: 'nope', unitId: 'u1' }));
  expect(texts()).toContain(en.lesson.notFoundTitle);
});
