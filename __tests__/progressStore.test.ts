import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  useProgressStore,
  nextVocabMastery,
  earnedBadgeSet,
  vocabIdsForKurdish,
  selectDailyXp,
  STORAGE_KEY,
  RAPID_FIRE_HIGHSCORE_KEY,
  STORY_XP,
  SRS_INTERVAL_DAYS,
} from '../src/stores/progressStore';
import { XP_PER_LESSON, XP_PER_PERFECT_LESSON } from '../src/theme';
import { dayKey } from '../src/utils/dates';

const store = () => useProgressStore.getState();
const setNow = (y: number, m: number, d: number, h = 15) => jest.setSystemTime(new Date(y, m - 1, d, h));
const DAY = 86_400_000;

beforeEach(async () => {
  jest.useFakeTimers();
  setNow(2026, 12, 10);
  await AsyncStorage.clear();
  await store().resetProgress();
  useProgressStore.setState({ hydrated: true });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('completeLesson', () => {
  it('awards XP, daily XP, streak and the first badge on the first completion', () => {
    const res = store().completeLesson('l1_1', 83, XP_PER_LESSON + 3, 6);
    expect(res.xpAwarded).toBe(13);
    expect(store().totalXp).toBe(13);
    expect(selectDailyXp(store())).toBe(13);
    expect(store().streakCount).toBe(1);
    expect(store().lessonProgress.l1_1).toMatchObject({ completed: true, score: 83, xpEarned: 13 });
    expect(res.newBadgeIds).toContain('first_lesson');
    expect(store().maxComboEver).toBe(6);
  });

  it('a replay that does not improve awards 0 XP (and the result says so)', () => {
    store().completeLesson('l1_1', 83, 13, 6);
    const res = store().completeLesson('l1_1', 50, 10, 2);
    expect(res.xpAwarded).toBe(0);
    expect(store().totalXp).toBe(13);
    expect(store().lessonProgress.l1_1.score).toBe(83);
  });

  it('an improved replay awards only the difference', () => {
    store().completeLesson('l1_1', 50, XP_PER_LESSON, 2);
    const res = store().completeLesson('l1_1', 100, XP_PER_PERFECT_LESSON + 3, 6);
    expect(res.xpAwarded).toBe(XP_PER_PERFECT_LESSON + 3 - XP_PER_LESSON);
    expect(store().totalXp).toBe(XP_PER_PERFECT_LESSON + 3);
    expect(store().lessonProgress.l1_1).toMatchObject({ score: 100, xpEarned: 18 });
  });

  it('regression: grinding small score improvements cannot farm XP', () => {
    for (const score of [0, 17, 33, 50, 67, 83]) store().completeLesson('l1_1', score, XP_PER_LESSON, 0);
    store().completeLesson('l1_1', 100, XP_PER_PERFECT_LESSON, 0);
    expect(store().totalXp).toBe(XP_PER_PERFECT_LESSON);
  });

  it('records saved before xpEarned existed are treated as already paid', () => {
    useProgressStore.setState({ lessonProgress: { l1_1: { lessonId: 'l1_1', completed: true, score: 80 } } });
    expect(store().completeLesson('l1_1', 90, XP_PER_LESSON, 0).xpAwarded).toBe(0);
    expect(store().completeLesson('l1_1', 100, XP_PER_PERFECT_LESSON, 0).xpAwarded).toBe(XP_PER_PERFECT_LESSON - XP_PER_LESSON);
  });

  it('adds the lesson\'s words to the review deck (missed ones due immediately)', () => {
    store().completeLesson('l1_1', 83, 13, 0, { taught: ['silav', 'spas', 'Silav li te!'], missed: ['heval'] });
    const [silav] = vocabIdsForKurdish('silav');
    const [heval] = vocabIdsForKurdish('heval');
    const m = store().vocabMastery;
    expect(m[silav]).toMatchObject({ masteryLevel: 1 });
    expect(new Date(m[silav].nextReviewAt!).getTime()).toBe(Date.now() + DAY);
    expect(m[heval]).toMatchObject({ masteryLevel: 0 });
    expect(new Date(m[heval].nextReviewAt!).getTime()).toBe(Date.now());
  });

  it('a missed word already in the deck steps down one level (not a full reset) and is due now', () => {
    const [silav] = vocabIdsForKurdish('silav');
    useProgressStore.setState({ vocabMastery: { [silav]: { vocabId: silav, masteryLevel: 5, nextReviewAt: new Date(Date.now() + 30 * DAY).toISOString() } } });
    store().completeLesson('l1_1', 83, 13, 0, { taught: ['silav'], missed: ['silav'] });
    expect(store().vocabMastery[silav].masteryLevel).toBe(4);
    expect(new Date(store().vocabMastery[silav].nextReviewAt!).getTime()).toBe(Date.now());
  });

  it('does not reset the schedule of words already in the deck', () => {
    const [spas] = vocabIdsForKurdish('spas');
    const scheduled = { vocabId: spas, masteryLevel: 4, nextReviewAt: new Date(Date.now() + 10 * DAY).toISOString() };
    useProgressStore.setState({ vocabMastery: { [spas]: scheduled } });
    store().completeLesson('l1_1', 100, 15, 0, { taught: ['spas'], missed: [] });
    expect(store().vocabMastery[spas]).toEqual(scheduled);
  });
});

describe('streak through the store', () => {
  it('continues when the next lesson is in the evening of the next day', () => {
    setNow(2026, 12, 10, 9);
    store().completeLesson('l1_1', 100, 15, 0);
    setNow(2026, 12, 11, 21);
    store().checkStreakValidity();
    expect(store().streakCount).toBe(1);
    store().completeLesson('l1_2', 100, 15, 0);
    expect(store().streakCount).toBe(2);
  });

  it('breaks after a fully missed day', () => {
    store().completeLesson('l1_1', 100, 15, 0);
    setNow(2026, 12, 12, 8);
    store().checkStreakValidity();
    expect(store().streakCount).toBe(0);
    store().completeLesson('l1_2', 100, 15, 0);
    expect(store().streakCount).toBe(1);
  });

  it('reports a new streak tier once (3 days → Spark)', () => {
    store().completeLesson('l1_1', 100, 15, 0);
    setNow(2026, 12, 11);
    expect(store().completeLesson('l1_2', 100, 15, 0).streakMilestone).toBeNull();
    setNow(2026, 12, 12);
    expect(store().completeLesson('l1_3', 100, 15, 0).streakMilestone?.label).toBe('Spark');
    expect(store().completeLesson('l1_4', 100, 15, 0).streakMilestone).toBeNull();
  });
});

describe('badges', () => {
  it('stay earned after the streak breaks, and are celebrated only once', () => {
    store().completeLesson('l1_1', 100, 15, 0);
    setNow(2026, 12, 11);
    store().completeLesson('l1_2', 100, 15, 0);
    setNow(2026, 12, 12);
    expect(store().completeLesson('l1_3', 100, 15, 0).newBadgeIds).toContain('streak_3');

    setNow(2026, 12, 20); // streak broken
    store().checkStreakValidity();
    expect(store().streakCount).toBe(0);
    expect(earnedBadgeSet(store()).has('streak_3')).toBe(true);

    store().completeLesson('l1_4', 100, 15, 0);
    setNow(2026, 12, 21);
    store().completeLesson('l2_1', 100, 15, 0);
    setNow(2026, 12, 22);
    expect(store().completeLesson('l2_2', 100, 15, 0).newBadgeIds).not.toContain('streak_3');
  });

  it('a vocab badge earned card by card is reported when the review ends', () => {
    // 10 words each one step below "mastered" and due now.
    const ids = ['v001', 'v002', 'v003', 'v004', 'v005', 'v006', 'v007', 'v008', 'v009', 'v010'];
    const due = new Date(Date.now() - 1000).toISOString();
    useProgressStore.setState({
      vocabMastery: Object.fromEntries(ids.map((id) => [id, { vocabId: id, masteryLevel: 3, nextReviewAt: due }])),
    });
    ids.forEach((id) => store().updateVocabMastery(id, true));
    expect(store().completeVocabReview(10).newBadgeIds).toContain('vocab_10_mastered');
  });

  it('the combo badge is reachable through Rapid Fire', () => {
    expect(store().recordRapidFire(9).newBadgeIds).not.toContain('combo_master');
    expect(store().recordRapidFire(12).newBadgeIds).toContain('combo_master');
    expect(store().maxComboEver).toBe(12);
  });
});

describe('spaced repetition', () => {
  const now = new Date(2026, 11, 10, 15);

  it('a new known card enters at level 1, due tomorrow', () => {
    const { mastery, counted } = nextVocabMastery('v1', undefined, true, now);
    expect(counted).toBe(true);
    expect(mastery.masteryLevel).toBe(1);
    expect(new Date(mastery.nextReviewAt!).getTime() - now.getTime()).toBe(SRS_INTERVAL_DAYS[1] * DAY);
  });

  it('regression: answering a card before it is due does not promote it', () => {
    const existing = { vocabId: 'v1', masteryLevel: 2, nextReviewAt: new Date(now.getTime() + 2 * DAY).toISOString() };
    const { mastery, counted } = nextVocabMastery('v1', existing, true, now);
    expect(counted).toBe(false);
    expect(mastery.masteryLevel).toBe(2);
    expect(mastery.nextReviewAt).toBe(existing.nextReviewAt);
  });

  it('a due card that is known moves up one level (max 5)', () => {
    const due = new Date(now.getTime() - 1).toISOString();
    expect(nextVocabMastery('v1', { vocabId: 'v1', masteryLevel: 2, nextReviewAt: due }, true, now).mastery.masteryLevel).toBe(3);
    expect(nextVocabMastery('v1', { vocabId: 'v1', masteryLevel: 5, nextReviewAt: due }, true, now).mastery.masteryLevel).toBe(5);
  });

  it('a forgotten card drops to level 0 and is due again now', () => {
    const { mastery } = nextVocabMastery('v1', { vocabId: 'v1', masteryLevel: 5, nextReviewAt: now.toISOString() }, false, now);
    expect(mastery.masteryLevel).toBe(0);
    expect(mastery.nextReviewAt).toBe(now.toISOString());
  });

  it('regression: cramming the same deck repeatedly cannot master it in one sitting', () => {
    for (let i = 0; i < 5; i++) store().updateVocabMastery('v001', true);
    expect(store().vocabMastery.v001.masteryLevel).toBe(1);
  });
});

describe('vocab review and stories', () => {
  it('a review with no real reviews earns no XP but still counts for the streak', () => {
    const res = store().completeVocabReview(0);
    expect(res.xpAwarded).toBe(0);
    expect(store().totalXp).toBe(0);
    expect(store().streakCount).toBe(1);
  });

  it('a story pays XP once', () => {
    expect(store().markStoryComplete('s1').xpAwarded).toBe(STORY_XP);
    expect(store().markStoryComplete('s1').xpAwarded).toBe(0);
    expect(store().totalXp).toBe(STORY_XP);
    expect(store().completedStories.s1).toBe(true);
  });
});

describe('practice without XP', () => {
  it('a failed story quiz still advances the streak and reports a new tier', () => {
    store().completeLesson('l1_1', 100, 15, 0);
    setNow(2026, 12, 11);
    store().completeLesson('l1_2', 100, 15, 0);
    setNow(2026, 12, 12);
    const res = store().recordPractice();
    expect(res.xpAwarded).toBe(0);
    expect(store().streakCount).toBe(3);
    expect(res.streakMilestone?.label).toBe('Spark');
  });
});

describe('daily goal', () => {
  it('resets at local midnight', () => {
    setNow(2026, 12, 10, 23);
    store().completeLesson('l1_1', 100, 15, 0);
    expect(selectDailyXp(store(), dayKey(new Date()))).toBe(15);
    setNow(2026, 12, 11, 0);
    expect(selectDailyXp(store(), dayKey(new Date()))).toBe(0);
    store().completeLesson('l1_2', 100, 15, 0);
    expect(selectDailyXp(store(), dayKey(new Date()))).toBe(15);
  });

  it('a clock set back a day does not wipe the newer day\'s tally', () => {
    store().completeLesson('l1_1', 100, 15, 0);
    setNow(2026, 12, 9);
    store().completeLesson('l1_2', 100, 15, 0);
    setNow(2026, 12, 10);
    expect(selectDailyXp(store(), dayKey(new Date()))).toBe(15);
  });
});

describe('persistence', () => {
  it('never writes before the saved progress was loaded', async () => {
    useProgressStore.setState({ hydrated: false });
    store().completeLesson('l1_1', 100, 15, 0);
    await store().saveToStorage();
    expect(await AsyncStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('saves and loads back everything, including badges', async () => {
    store().completeLesson('l1_1', 100, 15, 7);
    await store().saveToStorage();
    const saved = await AsyncStorage.getItem(STORAGE_KEY);
    await store().resetProgress();
    await AsyncStorage.setItem(STORAGE_KEY, saved!);
    await store().loadFromStorage();
    expect(store().totalXp).toBe(15);
    expect(store().maxComboEver).toBe(7);
    expect(store().earnedBadgeIds).toEqual(expect.arrayContaining(['first_lesson', 'perfect_lesson']));
    expect(store().hydrated).toBe(true);
  });

  it('migrates an old save (no badges stored) silently', async () => {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({
      totalXp: 250, currentLevel: 99, streakCount: 3, lastActiveDate: dayKey(new Date()),
      lessonProgress: { l1_1: { lessonId: 'l1_1', completed: true, score: 100 } },
    }));
    await store().loadFromStorage();
    expect(store().currentLevel).toBe(3); // derived from XP, never trusted from storage
    expect(store().earnedBadgeIds).toEqual(expect.arrayContaining(['first_lesson', 'perfect_lesson', 'streak_3']));
    expect(store().completeLesson('l1_2', 100, 15, 0).newBadgeIds).not.toContain('first_lesson');
  });

  it('survives corrupted storage', async () => {
    await AsyncStorage.setItem(STORAGE_KEY, '{not json');
    await store().loadFromStorage();
    expect(store().hydrated).toBe(true);
    expect(store().totalXp).toBe(0);
  });

  it('reset clears progress, badges, combo and the Rapid Fire record', async () => {
    store().completeLesson('l1_1', 100, 15, 12);
    store().recordRapidFire(12);
    await store().saveToStorage();
    await AsyncStorage.setItem(RAPID_FIRE_HIGHSCORE_KEY, '40');
    await store().resetProgress();
    expect(store().maxComboEver).toBe(0);
    expect(store().earnedBadgeIds).toEqual([]);
    expect(earnedBadgeSet(store()).size).toBe(0);
    expect(await AsyncStorage.getItem(STORAGE_KEY)).toBeNull();
    expect(await AsyncStorage.getItem(RAPID_FIRE_HIGHSCORE_KEY)).toBeNull();
  });
});

describe('tracks', () => {
  it('feeds a Sorani lesson\'s words into the Sorani deck only', () => {
    store().setActiveTrack('ckb');
    store().completeLesson('ckb-lesson', 100, 15, 0, { taught: ['gurg', 'seg'], missed: ['pişî'] });
    expect(Object.keys(store().vocabMastery).sort()).toEqual(['ckb-v073', 'ckb-v074', 'ckb-v080']);
    expect(store().vocabMastery['ckb-v080'].masteryLevel).toBe(0);
    store().setActiveTrack('kmr');
    expect(store().vocabMastery).toEqual({});
  });

  it('keeps earned badges across a track switch and a save and load', async () => {
    store().completeLesson('l1_1', 100, 15, 0);
    store().setActiveTrack('ckb');
    expect(earnedBadgeSet(store()).has('first_lesson')).toBe(true);
    await store().saveToStorage();
    await store().loadFromStorage();
    expect(store().activeTrack).toBe('ckb');
    expect(store().earnedBadgeIds).toEqual(expect.arrayContaining(['first_lesson', 'perfect_lesson']));
  });
});
