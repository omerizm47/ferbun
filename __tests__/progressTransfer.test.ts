import AsyncStorage from '@react-native-async-storage/async-storage';
import { RAPID_FIRE_HIGHSCORE_KEY, STORAGE_KEY, useProgressStore } from '../src/stores/progressStore';
import { PROGRESS_FILE_VERSION, parseProgressFile, serializeProgress } from '../src/stores/progressTransfer';
import { defaultProgress } from '../src/stores/progressMigration';
import { dayKey } from '../src/utils/dates';

const store = () => useProgressStore.getState();

beforeEach(async () => {
  await store().resetProgress();
  await AsyncStorage.clear();
  store().setActiveTrack('kmr');
});
afterEach(() => jest.restoreAllMocks());

const learnSomething = () => {
  store().setDisplayName('Zîn');
  store().completeLesson('l1_1', 100, 18, 6, { taught: ['silav', 'spas'], missed: ['heval'] });
  store().skipLessons(['l1_2']);
  store().recordStoryQuiz('s1', { percent: 67, passed: true });
  store().saveLessonDraft('l1_3', { queue: ['a', 'b'], index: 1, missed: [{ id: 'a', pairs: ['silav'] }], combo: 0, maxCombo: 0 });
  store().recordRapidFire({ right: 9, maxCombo: 4 });
  store().setActiveTrack('ckb');
  store().updateVocabMastery('ckb-v073', true);
};

/** The learner's data, without actions and without what is only about this session. */
const data = () => {
  const { reviewSession: _session, ...rest } = store();
  return JSON.parse(JSON.stringify(rest));
};

describe('a progress file', () => {
  it('carries everything to another phone', async () => {
    learnSomething();
    const before = data();
    const file = store().exportProgress();

    await store().resetProgress();
    expect(store().totalXp).toBe(0);
    expect(await store().importProgress(file)).toEqual({ ok: true });
    expect(data()).toEqual(before);

    // …and it is on disk, not only on the screen.
    await store().loadFromStorage();
    expect(data()).toEqual(before);
  });

  it('regression: replaces the Word Marathon record of the phone for good', async () => {
    store().recordRapidFire({ right: 5, maxCombo: 2 });
    const file = store().exportProgress();
    await AsyncStorage.setItem(RAPID_FIRE_HIGHSCORE_KEY, '37');
    await store().loadFromStorage();
    expect(store().rapidFireBest).toEqual({ kmr: 37 });
    expect(await store().importProgress(file)).toEqual({ ok: true });
    await store().loadFromStorage();
    expect(store().rapidFireBest).toEqual({ kmr: 5 });
  });

  it('is taken over even when the old record cannot be removed', async () => {
    store().recordRapidFire({ right: 5, maxCombo: 2 });
    const file = store().exportProgress();
    jest.spyOn(console, 'error').mockImplementation(() => {});
    jest.mocked(AsyncStorage.removeItem).mockRejectedValueOnce(new Error('locked'));
    expect(await store().importProgress(file)).toEqual({ ok: true });
  });

  it('says what is in it before anything is replaced', () => {
    learnSomething();
    const parsed = parseProgressFile(serializeProgress(JSON.parse(store().exportProgress()).progress, new Date('2026-12-10T10:00:00Z')));
    expect(parsed).toMatchObject({
      ok: true,
      summary: { exportedAt: '2026-12-10T10:00:00.000Z', totalXp: store().totalXp, lessons: 1, words: 4, stories: 1 },
    });
  });

  it('survives an editor that adds a byte order mark', () => {
    expect(parseProgressFile(`\uFEFF${store().exportProgress()}`).ok).toBe(true);
  });
});

describe('a file that is not one', () => {
  const file = (more: object) =>
    JSON.stringify({ kind: 'ferbun-progress', version: PROGRESS_FILE_VERSION, progress: defaultProgress(), ...more });
  const reasonOf = (text: string) => {
    const parsed = parseProgressFile(text);
    return parsed.ok ? 'ok' : parsed.reason;
  };

  it('is refused with the reason', () => {
    expect(reasonOf(file({}))).toBe('ok');
    ['', 'hello', '{"kind":"ferbun-progress","ver'].forEach((text) => expect(reasonOf(text)).toBe('unreadable'));
    ['null', '[]', '42', '{}', JSON.stringify(defaultProgress()), file({ kind: 'other' }), file({ version: '1' }),
      file({ progress: null }), file({ progress: [] }), file({ progress: {} }), file({ progress: { schemaVersion: 2 } }),
    ].forEach((text) => expect(reasonOf(text)).toBe('not_progress'));
    expect(reasonOf(file({ version: PROGRESS_FILE_VERSION + 1 }))).toBe('newer_version');
    expect(reasonOf(file({ progress: { ...defaultProgress(), schemaVersion: 3 } }))).toBe('newer_version');
  });

  it('leaves the progress on the phone alone', async () => {
    store().completeLesson('l1_1', 100, 15, 0);
    expect(await store().importProgress('hello')).toEqual({ ok: false, reason: 'unreadable' });
    expect(store().totalXp).toBe(15);
  });

  it('and so does a good one that cannot be saved', async () => {
    const good = file({ progress: { ...defaultProgress(), totalXp: 500 } });
    store().completeLesson('l1_1', 100, 15, 0);
    jest.spyOn(console, 'error').mockImplementation(() => {});
    jest.mocked(AsyncStorage.setItem).mockRejectedValueOnce(new Error('full'));
    expect(await store().importProgress(good)).toEqual({ ok: false, reason: 'not_saved' });
    expect(store().totalXp).toBe(15);

    useProgressStore.setState({ hydrated: false });
    expect(await store().importProgress(good)).toEqual({ ok: false, reason: 'not_saved' });
    useProgressStore.setState({ hydrated: true });
  });

  it('cannot bring in values the app could not have written', async () => {
    const progress = {
      ...defaultProgress(),
      totalXp: '9999', streakCount: -4, lastActiveDate: dayKey(), avatarColor: 'url(x)', activeTrack: 'xx',
      earnedBadgeIds: [1, 'first_lesson'], rapidFireBest: { kmr: 'many', other: 5, ckb: 12 },
      tracks: { kmr: { lessonProgress: { l1_1: { completed: 'yes', score: -3 } }, vocabMastery: [], completedStories: 3 }, zz: {} },
    };
    expect(await store().importProgress(file({ progress }))).toEqual({ ok: true });
    expect(store()).toMatchObject({
      totalXp: 0, currentLevel: 1, streakCount: 0, avatarColor: '#E85D00', activeTrack: 'kmr',
      earnedBadgeIds: ['first_lesson'], rapidFireBest: { kmr: 0, ckb: 12 }, vocabMastery: {}, completedStories: {},
      lessonProgress: { l1_1: { lessonId: 'l1_1', completed: false, score: 0 } },
    });
    expect(Object.keys(JSON.parse((await AsyncStorage.getItem(STORAGE_KEY))!).tracks)).toEqual(['kmr', 'ckb']);
  });
});
