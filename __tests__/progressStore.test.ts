import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  useProgressStore,
  nextVocabMastery,
  earnedBadgeSet,
  hasTrackProgress,
  vocabIdsForKurdish,
  selectDailyXp,
  selectDueVocabIds,
  selectStreakStatus,
  selectWeakVocabIds,
  STORAGE_KEY,
  RAPID_FIRE_HIGHSCORE_KEY,
  STORY_XP,
  SRS_INTERVAL_DAYS,
} from '../src/stores/progressStore';
import { PROGRESS_BACKUP_KEY, PROGRESS_DAMAGED_KEY } from '../src/stores/progressMigration';
import { getTrack } from '../src/data/tracks';
import {
  RAPID_FIRE_MIN_RIGHT,
  XP_PER_LESSON,
  XP_PER_LESSON_REPLAY,
  XP_PER_PERFECT_LESSON,
  XP_PER_RAPID_FIRE,
  XP_PER_REVIEWED_WORD,
} from '../src/theme';
import { dayKey } from '../src/utils/dates';
import { isLessonUnlocked, isUnitUnlockedById } from '../src/utils/unlock';

const store = () => useProgressStore.getState();
const setNow = (y: number, m: number, d: number, h = 15) => jest.setSystemTime(new Date(y, m - 1, d, h));
const DAY = 86_400_000;
const inDays = (n: number) => new Date(Date.now() + n * DAY).toISOString();
const storedJson = async () => JSON.parse((await AsyncStorage.getItem(STORAGE_KEY))!);

beforeEach(async () => {
  jest.useFakeTimers();
  setNow(2026, 12, 10);
  await store().resetProgress();
  await AsyncStorage.clear();
  store().setActiveTrack('kmr');
  await AsyncStorage.clear();
});

afterEach(() => {
  jest.restoreAllMocks();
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

  it('says what a better run could still add, and when there is nothing left', () => {
    // l1_1 has 6 exercises, so its best is 15 for a perfect run + 3 for the combo.
    const first = store().completeLesson('l1_1', 83, 9, 4);
    expect(first).toMatchObject({ comboBonus: 0, xpLeft: 9 });
    expect(store().completeLesson('l1_1', 83, 9, 4)).toMatchObject({ xpAwarded: 0, xpLeft: 9 });
    expect(store().completeLesson('l1_1', 100, 18, 6)).toMatchObject({ xpAwarded: 9, xpLeft: 0 });
    expect(store().completeLesson('l1_1', 100, 18, 6)).toMatchObject({ xpAwarded: 0, xpLeft: 0 });
  });

  it('names a combo bonus only when this run was paid one', () => {
    expect(store().completeLesson('l1_1', 100, 18, 6)).toMatchObject({ xpAwarded: 18, comboBonus: 3 });
    store().completeLesson('l1_2', 83, 9, 5);
    expect(store().completeLesson('l1_2', 100, 18, 6)).toMatchObject({ xpAwarded: 9, comboBonus: 0 });
  });

  it('a finished lesson pays a little practice XP again, once a day', () => {
    store().completeLesson('l1_1', 100, 18, 6);
    expect(store().completeLesson('l1_1', 100, 18, 6).xpAwarded).toBe(0); // the day it was learned
    setNow(2026, 12, 11);
    expect(store().completeLesson('l1_1', 50, 8, 2)).toMatchObject({ xpAwarded: XP_PER_LESSON_REPLAY, comboBonus: 0 });
    expect(store().completeLesson('l1_1', 100, 18, 6).xpAwarded).toBe(0);
    expect(store().lessonProgress.l1_1).toMatchObject({ score: 100, xpEarned: 18 });
    setNow(2026, 12, 12);
    expect(store().completeLesson('l1_1', 100, 18, 6).xpAwarded).toBe(XP_PER_LESSON_REPLAY);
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
    useProgressStore.setState({ lessonProgress: { l1_1: { lessonId: 'l1_1', completed: true, score: 80, practisedOn: dayKey() } } });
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

  it('a word missed in the lesson still pays its review XP later that day', () => {
    const [heval] = vocabIdsForKurdish('heval');
    store().completeLesson('l1_1', 83, 9, 0, { taught: ['heval'], missed: ['heval'] });
    expect(store().updateVocabMastery(heval, true)).toEqual({ counted: true, xpAwarded: XP_PER_REVIEWED_WORD });
  });

  it.each(['en', 'tr'] as const)('homonyms: only the meaning that was taught joins the deck (%s)', (lang) => {
    const taught = (lessonId: string, ku: string) =>
      getTrack('kmr').content.getLessonTeachCards(lessonId, lang)
        .filter((card) => card.ku === ku)
        .map((card) => ({ ku: card.ku, gloss: card.en }));
    store().completeLesson('l5_1', 100, 15, 0, { taught: taught('l5_1', 'roj'), missed: [] });
    expect(Object.keys(store().vocabMastery)).toEqual(['v087']); // sun, not day
    store().completeLesson('l7_2', 100, 15, 0, { taught: taught('l7_2', 'xwarin'), missed: [] });
    expect(Object.keys(store().vocabMastery)).toEqual(['v087', 'v168']); // to eat, not food
  });

  it('a gloss that fits no homonym leaves them all in', () => {
    expect(vocabIdsForKurdish('roj', undefined, 'something else').sort()).toEqual(['v087', 'v151']);
    expect(vocabIdsForKurdish('roj').sort()).toEqual(['v087', 'v151']);
  });
});

describe('skipping lessons', () => {
  const [unit, nextUnit] = getTrack('kmr').content.courses[0].units;
  const ids = unit.lessons.map((l) => l.id);

  it('opens what comes after, and counts for nothing', () => {
    store().skipLessons(ids);
    expect(isUnitUnlockedById(nextUnit.id, store().isLessonPassed)).toBe(true);
    expect(isLessonUnlocked(nextUnit.lessons[0].id, store().isLessonPassed)).toBe(true);
    expect(isLessonUnlocked(nextUnit.lessons[1].id, store().isLessonPassed)).toBe(false);
    ids.forEach((id) => expect(store().isLessonCompleted(id)).toBe(false));
    expect(store()).toMatchObject({ totalXp: 0, streakCount: 0, earnedBadgeIds: [] });
    expect(earnedBadgeSet(store()).size).toBe(0);
  });

  it('a skipped lesson is still new when it is done, and a finished one is never marked skipped', () => {
    store().skipLessons([ids[0]]);
    const res = store().completeLesson(ids[0], 83, 9, 0);
    expect(res.xpAwarded).toBe(9);
    expect(res.newBadgeIds).toContain('first_lesson');
    store().skipLessons([ids[0]]);
    expect(store().lessonProgress[ids[0]]).toMatchObject({ completed: true, score: 83 });
    expect(store().lessonProgress[ids[0]].skipped).toBeUndefined();
  });

  it('survives a save and load', async () => {
    store().skipLessons([ids[0]]);
    await store().saveToStorage();
    await store().loadFromStorage();
    expect(store().isLessonPassed(ids[0])).toBe(true);
    expect(store().isLessonCompleted(ids[0])).toBe(false);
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

  it('forgives one missed day and says so', () => {
    store().completeLesson('l1_1', 100, 15, 0);
    setNow(2026, 12, 12, 8);
    store().checkStreakValidity();
    expect(selectStreakStatus(store())).toMatchObject({ kind: 'rescue', count: 1 });
    expect(store().completeLesson('l1_2', 100, 15, 0).streakForgiven).toBe(true);
    expect(store().streakCount).toBe(2);
    expect(selectStreakStatus(store())).toEqual({ kind: 'done', count: 2, forgaveYesterday: true });
    expect(store().completeLesson('l1_3', 100, 15, 0).streakForgiven).toBe(false);
  });

  it('breaks after two missed days, and the best streak is remembered', async () => {
    store().completeLesson('l1_1', 100, 15, 0);
    setNow(2026, 12, 11);
    store().completeLesson('l1_2', 100, 15, 0);
    setNow(2026, 12, 14, 8);
    store().checkStreakValidity();
    expect(store().streakCount).toBe(0);
    store().completeLesson('l1_3', 100, 15, 0);
    expect(store()).toMatchObject({ streakCount: 1, bestStreak: 2 });
    await store().saveToStorage();
    await store().loadFromStorage();
    expect(store()).toMatchObject({ streakCount: 1, bestStreak: 2 });
  });

  it.each([
    ['is started', () => store().loadFromStorage()],
    ['stays open', async () => {}],
  ])('regression: the app that %s while the clock is ahead does not destroy the streak', async (_, open) => {
    useProgressStore.setState({ streakCount: 40, streakRun: 40, lastActiveDate: dayKey() });
    await store().saveToStorage();
    setNow(2026, 12, 13);
    await open();
    store().checkStreakValidity();
    expect(store().streakCount).toBe(0);
    store().setAvatar('star', '#112233'); // anything that saves
    await store().saveToStorage();
    expect((await storedJson()).streakCount).toBe(40);
    setNow(2026, 12, 11);
    await open();
    store().checkStreakValidity();
    expect(store().streakCount).toBe(40);
    expect(store().recordPractice()).toBeTruthy();
    expect(store().streakCount).toBe(41);
  });

  it('regression: one lesson dated weeks ahead does not freeze the streak or the daily goal', () => {
    store().completeLesson('l1_1', 100, 15, 0);
    setNow(2027, 1, 10);
    store().completeLesson('l1_2', 100, 15, 0);
    setNow(2026, 12, 11);
    store().completeLesson('l1_3', 100, 15, 0);
    expect(selectDailyXp(store())).toBe(15);
    expect(store().streakCount).toBe(2);
    setNow(2026, 12, 12);
    store().completeLesson('l1_4', 100, 15, 0);
    expect(selectDailyXp(store())).toBe(15);
    expect(store().streakCount).toBe(3);
  });

  describe('with the app started anew each day', () => {
    const practiseOn = async (day: number) => {
      setNow(2026, 12, day);
      await store().loadFromStorage();
      store().recordPractice();
      await store().saveToStorage();
      return store().streakCount;
    };

    it('the forgiven day is remembered: a second one in the same week ends the streak', async () => {
      expect(await practiseOn(10)).toBe(1);
      expect(await practiseOn(12)).toBe(2);
      expect(await practiseOn(14)).toBe(1);
    });

    it('so is the run from before a wrong date', async () => {
      useProgressStore.setState({ streakRun: 39, lastActiveDate: dayKey(new Date(2026, 11, 9)) });
      await store().saveToStorage();
      expect(await practiseOn(10)).toBe(40);
      expect(await practiseOn(25)).toBe(1);
      expect(await practiseOn(11)).toBe(41);
      expect(await practiseOn(1)).toBe(42);
      expect(await practiseOn(13)).toBe(43);
    });

    it('regression: a wrong date awards no streak badge that was never reached', async () => {
      useProgressStore.setState({ streakRun: 27, lastActiveDate: dayKey(new Date(2026, 10, 30)) });
      await store().saveToStorage();
      expect(await practiseOn(1)).toBe(28);
      for (let day = 7; day <= 16; day++) await practiseOn(day);
      expect(await practiseOn(10)).toBe(11);
      expect(store().bestStreak).toBe(28);
      expect(store().earnedBadgeIds).not.toContain('streak_30');
      expect(await practiseOn(17)).toBe(11);
    });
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
    expect(store().completeVocabReview().newBadgeIds).toContain('vocab_10_mastered');
    expect(store().completeVocabReview().newBadgeIds).toEqual([]);
  });

  it('the combo badge is reachable through Word Marathon', () => {
    expect(store().recordRapidFire({ right: 9, maxCombo: 9 }).newBadgeIds).not.toContain('combo_master');
    expect(store().recordRapidFire({ right: 12, maxCombo: 12 }).newBadgeIds).toContain('combo_master');
    expect(store().maxComboEver).toBe(12);
  });

  it('regression: the one Sorani story does not make a story champion', () => {
    store().setActiveTrack('ckb');
    const stories = getTrack('ckb').content.stories;
    if (stories.length >= 10) return; // by then it is a collection worth finishing
    const earned = stories.flatMap((s) => store().markStoryComplete(s.id).newBadgeIds);
    expect(earned).toContain('first_story');
    expect(earned).not.toContain('all_stories');
  });

  it('every Kurmanji story does, and a badge once earned stays', () => {
    const results = getTrack('kmr').content.stories.map((s) => store().markStoryComplete(s.id).newBadgeIds);
    expect(results.pop()).toContain('all_stories');
    expect(results.flat()).not.toContain('all_stories');
    useProgressStore.setState({ completedStories: {} });
    expect(earnedBadgeSet(store()).has('all_stories')).toBe(true);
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

  it('a forgotten card drops one level and is due again now, due or not', () => {
    for (const nextReviewAt of [now.toISOString(), new Date(now.getTime() + 20 * DAY).toISOString()]) {
      const { mastery } = nextVocabMastery('v1', { vocabId: 'v1', masteryLevel: 5, nextReviewAt }, false, now);
      expect(mastery.masteryLevel).toBe(4);
      expect(mastery.nextReviewAt).toBe(now.toISOString());
    }
  });

  it('a card falls once a day at most, and knowing it again the same day does not climb back', () => {
    let { mastery } = nextVocabMastery('v1', { vocabId: 'v1', masteryLevel: 4, nextReviewAt: now.toISOString() }, false, now);
    mastery = nextVocabMastery('v1', mastery, false, now).mastery;
    expect(mastery.masteryLevel).toBe(3);
    mastery = nextVocabMastery('v1', mastery, true, now).mastery;
    expect(mastery.masteryLevel).toBe(3);
    expect(new Date(mastery.nextReviewAt!).getTime()).toBe(now.getTime() + SRS_INTERVAL_DAYS[3] * DAY);
    // Known in between or not, it has fallen for today.
    for (const known of [false, true, false, true]) mastery = nextVocabMastery('v1', mastery, known, now).mastery;
    expect(mastery.masteryLevel).toBe(3);
    // The next day a miss counts again.
    const tomorrow = new Date(now.getTime() + DAY);
    expect(nextVocabMastery('v1', mastery, false, tomorrow).mastery.masteryLevel).toBe(2);
  });

  it('a card that fell yesterday and is known today is back where it was', () => {
    const missed = nextVocabMastery('v1', { vocabId: 'v1', masteryLevel: 4, nextReviewAt: inDays(5) }, false, now).mastery;
    expect(nextVocabMastery('v1', missed, true, new Date(now.getTime() + DAY)).mastery.masteryLevel).toBe(4);
  });

  it('a new word missed first and then known is due tomorrow, not again right away', () => {
    store().updateVocabMastery('v001', false);
    expect(selectDueVocabIds(store().vocabMastery)).toEqual(['v001']);
    store().updateVocabMastery('v001', true);
    expect(selectDueVocabIds(store().vocabMastery)).toEqual([]);
    expect(store().vocabMastery.v001.masteryLevel).toBe(1);
  });

  it('regression: a review is due on the calendar day, whatever the hour', () => {
    setNow(2026, 12, 10, 20);
    store().updateVocabMastery('v001', true);
    expect(selectDueVocabIds(store().vocabMastery, new Date(2026, 11, 10, 23, 59).getTime())).toEqual([]);
    expect(selectDueVocabIds(store().vocabMastery, new Date(2026, 11, 11, 0, 1).getTime())).toEqual(['v001']);
    setNow(2026, 12, 11, 8);
    expect(store().getDueVocabIds()).toEqual(['v001']);
    expect(store().updateVocabMastery('v001', true).counted).toBe(true);
    expect(store().vocabMastery.v001.masteryLevel).toBe(2);
  });

  it('a review dated further ahead than any interval came from a wrong clock and is due', () => {
    const far = { v1: { vocabId: 'v1', masteryLevel: 3, nextReviewAt: inDays(200) } };
    expect(selectDueVocabIds(far)).toEqual(['v1']);
    expect(selectDueVocabIds({ v1: { ...far.v1, nextReviewAt: inDays(30) } })).toEqual([]);
  });

  it('regression: cramming the same deck repeatedly cannot master it in one sitting', () => {
    for (let i = 0; i < 5; i++) store().updateVocabMastery('v001', true);
    expect(store().vocabMastery.v001.masteryLevel).toBe(1);
  });
});

describe('weak words', () => {
  it('are the words that were missed, not the ones known at first sight', () => {
    ['v001', 'v002', 'v003'].forEach((id) => store().updateVocabMastery(id, true));
    expect(selectWeakVocabIds(store().vocabMastery)).toEqual([]);
    store().updateVocabMastery('v002', false);
    store().updateVocabMastery('v004', false);
    expect(selectWeakVocabIds(store().vocabMastery).sort()).toEqual(['v002', 'v004']);
  });

  it('leave the list as soon as they are known again, even before they are due', () => {
    store().updateVocabMastery('v001', false);
    store().updateVocabMastery('v001', true);
    expect(selectWeakVocabIds(store().vocabMastery)).toEqual([]);
    useProgressStore.setState({
      vocabMastery: { v002: { vocabId: 'v002', masteryLevel: 3, nextReviewAt: inDays(5), missedAt: inDays(-1) } },
    });
    expect(selectWeakVocabIds(store().vocabMastery)).toEqual(['v002']);
    store().updateVocabMastery('v002', true);
    expect(selectWeakVocabIds(store().vocabMastery)).toEqual([]);
    expect(store().vocabMastery.v002).toMatchObject({ masteryLevel: 3 });
  });

  it('in a save from before misses were dated are the ones at level 0', () => {
    const old = (masteryLevel: number) => ({
      vocabId: `l${masteryLevel}`, masteryLevel, nextReviewAt: inDays(1), lastReviewedAt: inDays(-1),
    });
    expect(selectWeakVocabIds({ l0: old(0), l1: old(1), l2: old(2) })).toEqual(['l0']);
  });
});

describe('adding a word by hand', () => {
  it('makes it due now and changes nothing else', async () => {
    const before = store();
    expect(store().addWordToDeck('v001')).toBe(true);
    expect(selectDueVocabIds(store().vocabMastery)).toEqual(['v001']);
    expect(store()).toMatchObject({
      totalXp: before.totalXp,
      dailyXp: before.dailyXp,
      streakCount: before.streakCount,
      lastActiveDate: before.lastActiveDate,
      earnedBadgeIds: before.earnedBadgeIds,
    });
    expect((await storedJson()).tracks.kmr.vocabMastery.v001.masteryLevel).toBe(0);
  });

  it('is not a word the learner got wrong', () => {
    store().addWordToDeck('v001');
    expect(selectWeakVocabIds(store().vocabMastery)).toEqual([]);
    store().updateVocabMastery('v001', false);
    expect(selectWeakVocabIds(store().vocabMastery)).toEqual(['v001']);
  });

  it('starts like any new card: known today, due again tomorrow, and paid once', () => {
    store().addWordToDeck('v001');
    expect(store().updateVocabMastery('v001', true).xpAwarded).toBe(XP_PER_REVIEWED_WORD);
    expect(store().vocabMastery.v001).toMatchObject({ masteryLevel: 1, nextReviewAt: inDays(1) });
  });

  it('leaves the schedule of a word that is in the deck already', () => {
    const scheduled = { vocabId: 'v001', masteryLevel: 4, nextReviewAt: inDays(10) };
    useProgressStore.setState({ vocabMastery: { v001: scheduled } });
    expect(store().addWordToDeck('v001')).toBe(false);
    expect(store().vocabMastery.v001).toEqual(scheduled);
  });
});

describe('review XP', () => {
  const dueWords = (n: number) =>
    Object.fromEntries(Array.from({ length: n }, (_, i) => `v${String(i + 1).padStart(3, '0')}`)
      .map((id) => [id, { vocabId: id, masteryLevel: 2, nextReviewAt: inDays(-1) }]));

  it('grows with the number of due words', () => {
    useProgressStore.setState({ vocabMastery: dueWords(60) });
    store().getDueVocabIds().forEach((id) => store().updateVocabMastery(id, true));
    expect(store().completeVocabReview()).toMatchObject({ reviewed: 60, xpAwarded: 60 * XP_PER_REVIEWED_WORD });
    expect(selectDailyXp(store())).toBe(60);
  });

  it('regression: leaving early keeps the XP and the streak of the cards that were answered', () => {
    useProgressStore.setState({ vocabMastery: dueWords(10) });
    store().getDueVocabIds().slice(0, 9).forEach((id) => store().updateVocabMastery(id, true));
    // Already safe here, before the screen has said anything about leaving.
    expect(store()).toMatchObject({ totalXp: 9, streakCount: 1 });
    expect(store().completeVocabReview({ leftEarly: true })).toMatchObject({ reviewed: 9, xpAwarded: 9 });
    expect(store().completeVocabReview({ leftEarly: true })).toMatchObject({ reviewed: 0, xpAwarded: 0 });
    expect(store().totalXp).toBe(9);
  });

  it('opening a deck and leaving without an answer is not practice', () => {
    store().startVocabReview();
    store().completeVocabReview({ leftEarly: true });
    expect(store().streakCount).toBe(0);
  });

  it('regression: "don\'t know" then "know" cannot farm XP', () => {
    useProgressStore.setState({ vocabMastery: dueWords(1) });
    for (let i = 0; i < 11; i++) {
      store().updateVocabMastery('v001', false);
      store().updateVocabMastery('v001', true);
      store().completeVocabReview();
    }
    expect(store().totalXp).toBe(XP_PER_REVIEWED_WORD);
  });

  it('missing a word on purpose before it is due does not make it pay', () => {
    useProgressStore.setState({ vocabMastery: { v001: { vocabId: 'v001', masteryLevel: 2, nextReviewAt: inDays(2) } } });
    expect(store().updateVocabMastery('v001', false).counted).toBe(false);
    expect(store().updateVocabMastery('v001', true).counted).toBe(false);
    expect(store().totalXp).toBe(0);
  });

  it('nor does missing it in the Word Marathon, unless it was due anyway', () => {
    const word = (nextReviewAt: string) => ({ vocabId: 'v001', masteryLevel: 2, nextReviewAt });
    useProgressStore.setState({ vocabMastery: { v001: word(inDays(2)) } });
    store().recordRapidFire({ right: 0, maxCombo: 0, missedIds: ['v001'] });
    expect(store().updateVocabMastery('v001', true).counted).toBe(false);
    expect(store().totalXp).toBe(0);
    useProgressStore.setState({ vocabMastery: { v001: word(inDays(-1)) } });
    store().recordRapidFire({ right: 0, maxCombo: 0, missedIds: ['v001'] });
    expect(store().updateVocabMastery('v001', true).counted).toBe(true);
  });

  it('a session does not inherit what an earlier one left open', () => {
    store().updateVocabMastery('v001', true);
    store().startVocabReview();
    store().updateVocabMastery('v002', true);
    expect(store().completeVocabReview().reviewed).toBe(1);
  });

  it('undo takes the last answer back with its XP, streak and level', () => {
    useProgressStore.setState({ vocabMastery: dueWords(2), totalXp: 99, currentLevel: 1 });
    const before = store().vocabMastery;
    store().updateVocabMastery('v001', false);
    expect(store()).toMatchObject({ totalXp: 100, currentLevel: 2, streakCount: 1 });
    expect(store().undoVocabAnswer()).toBe('v001');
    expect(store()).toMatchObject({ totalXp: 99, currentLevel: 1, streakCount: 0, lastActiveDate: null });
    expect(store().vocabMastery).toEqual(before);
    expect(store().undoVocabAnswer()).toBeNull(); // one step only
    store().updateVocabMastery('v001', true);
    expect(store().completeVocabReview()).toMatchObject({ reviewed: 1, xpAwarded: 1, leveledUp: true });
  });

  it.each([
    ['a forgiven day and a new badge', { streakRun: 2, bestStreak: 2, lastActiveDate: '2026-12-08' }, ['forgivenDay', 'bestStreak', 'earnedBadgeIds']],
    ['a new start', { streakRun: 9, bestStreak: 9, lastActiveDate: '2026-12-01' }, ['streakBefore']],
  ])('undo leaves nothing behind, in the store or on the disk: %s', async (_, streak, changed) => {
    const lastActiveDate = dayKey(new Date(`${streak.lastActiveDate}T12:00`));
    useProgressStore.setState({
      vocabMastery: dueWords(2), totalXp: 99, dailyXp: 7, dailyXpDate: lastActiveDate, ...streak, lastActiveDate,
    });
    store().checkStreakValidity();
    await store().saveToStorage();
    const data = () => JSON.parse(JSON.stringify({ ...store(), reviewSession: null }));
    const before = { data: data(), stored: await storedJson() };

    store().updateVocabMastery('v001', true);
    await store().saveToStorage();
    const after = await storedJson();
    ['streakCount', 'lastActiveDate', 'dailyXp', 'dailyXpDate', 'totalXp', 'currentLevel', ...changed]
      .forEach((field) => expect([field, after[field]]).not.toEqual([field, before.stored[field]]));

    store().undoVocabAnswer();
    await store().saveToStorage();
    expect({ data: data(), stored: await storedJson() }).toEqual(before);
  });

  it('the daily goal can be reached by honest work when everything is learned', () => {
    const lessons = getTrack('kmr').content.courses.flatMap((c) => c.units.flatMap((u) => u.lessons));
    lessons.forEach((l) => store().completeLesson(l.id, 100, 20, 7));
    setNow(2027, 1, 10);
    lessons.slice(0, 9).forEach((l) => store().completeLesson(l.id, 100, 20, 7));
    store().recordRapidFire({ right: 20, maxCombo: 5 });
    expect(selectDailyXp(store())).toBe(9 * XP_PER_LESSON_REPLAY + XP_PER_RAPID_FIRE); // 50
  });
});

describe('Word Marathon', () => {
  it('keeps the streak and pays a little, once a day', () => {
    const res = store().recordRapidFire({ right: RAPID_FIRE_MIN_RIGHT, maxCombo: 3 });
    expect(res).toMatchObject({ counted: true, xpAwarded: XP_PER_RAPID_FIRE, isNewBest: true, best: 5 });
    expect(store().streakCount).toBe(1);
    expect(store().recordRapidFire({ right: 30, maxCombo: 3 })).toMatchObject({ counted: true, xpAwarded: 0 });
    setNow(2026, 12, 11);
    expect(store().recordRapidFire({ right: 6, maxCombo: 3 })).toMatchObject({ xpAwarded: XP_PER_RAPID_FIRE, isNewBest: false, best: 30 });
    expect(store().streakCount).toBe(2);
  });

  it('a round with too few right answers is not practice', () => {
    const res = store().recordRapidFire({ right: RAPID_FIRE_MIN_RIGHT - 1, maxCombo: 2 });
    expect(res).toMatchObject({ counted: false, xpAwarded: 0 });
    expect(store()).toMatchObject({ streakCount: 0, lastActiveDate: null, totalXp: 0 });
  });

  it('brings missed words of the deck back today without dropping them, and adds no new ones', () => {
    useProgressStore.setState({ vocabMastery: { v001: { vocabId: 'v001', masteryLevel: 4, nextReviewAt: inDays(9) } } });
    store().recordRapidFire({ right: 8, maxCombo: 4, missedIds: ['v001', 'v002'] });
    expect(Object.keys(store().vocabMastery)).toEqual(['v001']);
    expect(store().vocabMastery.v001.masteryLevel).toBe(4);
    expect(store().getDueVocabIds()).toEqual(['v001']);
    expect(selectWeakVocabIds(store().vocabMastery)).toEqual(['v001']);
  });

  it('regression: missing a word here is no short cut to mastering it', () => {
    const miss = () => store().recordRapidFire({ right: 0, maxCombo: 0, missedIds: ['v001'] });
    store().updateVocabMastery('v001', true);
    for (let day = 11; day <= 20; day++) {
      miss();
      setNow(2026, 12, day);
      expect(store().getDueVocabIds()).toEqual(['v001']);
      store().updateVocabMastery('v001', true);
      expect(store().vocabMastery.v001).toMatchObject({ masteryLevel: 1, nextReviewAt: inDays(1) });
    }
    // Left alone it climbs as any other word.
    setNow(2026, 12, 21);
    store().updateVocabMastery('v001', true);
    expect(store().vocabMastery.v001.masteryLevel).toBe(2);
  });

  it('a word missed here and then on a card falls once, and is back where it was when known the next day', () => {
    useProgressStore.setState({ vocabMastery: { v001: { vocabId: 'v001', masteryLevel: 3, nextReviewAt: inDays(4) } } });
    store().recordRapidFire({ right: 0, maxCombo: 0, missedIds: ['v001'] });
    store().updateVocabMastery('v001', false);
    store().recordRapidFire({ right: 0, maxCombo: 0, missedIds: ['v001'] });
    store().updateVocabMastery('v001', false);
    expect(store().vocabMastery.v001.masteryLevel).toBe(2);
    setNow(2026, 12, 11);
    store().updateVocabMastery('v001', true);
    expect(store().vocabMastery.v001.masteryLevel).toBe(3);
  });

  it('keeps a best score per variety, and reads the old shared one as Kurmanji', async () => {
    await AsyncStorage.setItem(RAPID_FIRE_HIGHSCORE_KEY, '45');
    await store().loadFromStorage();
    expect(store().rapidFireBest).toEqual({ kmr: 45 });
    store().setActiveTrack('ckb');
    expect(store().recordRapidFire({ right: 7, maxCombo: 2 })).toMatchObject({ best: 7, isNewBest: true });
    await store().saveToStorage();
    await store().loadFromStorage();
    expect(store().rapidFireBest).toEqual({ kmr: 45, ckb: 7 });
  });
});

describe('vocab review and stories', () => {
  it('a review with no real reviews earns no XP but still counts for the streak', () => {
    const res = store().completeVocabReview();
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
  beforeEach(() => {
    // Each load reports what it found, for the developer.
    jest.spyOn(console, 'log').mockImplementation(() => {});
  });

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

  describe('badges of an old save that has none stored', () => {
    const { courses, stories } = getTrack('kmr').content;
    const units = courses.flatMap((c) => c.units);
    const lessonIds = units.filter((u) => !u.lateAddition).flatMap((u) => u.lessons.map((l) => l.id));
    const storyIds = stories.map((s) => s.id).filter((id) => /^s([1-9]|1[0-3])$/.test(id));
    const load = async (more: object) => {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(more));
      await store().loadFromStorage();
      return store().earnedBadgeIds;
    };
    const done = (ids: string[]) => Object.fromEntries(ids.map((id) => [id, { lessonId: id, completed: true, score: 100 }]));
    const read = (ids: string[]) => Object.fromEntries(ids.map((id) => [id, true]));

    it('regression: whoever finished the course before it grew stays a teacher', async () => {
      expect(lessonIds).toHaveLength(40);
      expect(units.some((u) => u.lateAddition)).toBe(true);
      expect(await load({ lessonProgress: done(lessonIds) })).toContain('all_lessons');
      expect(store().completeLesson(lessonIds[0], 100, 15, 0).newBadgeIds).not.toContain('all_lessons');
      expect(await load({ lessonProgress: done(lessonIds.slice(1)) })).not.toContain('all_lessons');
      // A save that lists its badges has the last word.
      expect(await load({ lessonProgress: done(lessonIds), earnedBadgeIds: [] })).toEqual([]);
    });

    it('and whoever read every story there was stays a champion', async () => {
      expect(storyIds).toHaveLength(13);
      expect(await load({ completedStories: read(storyIds) })).toContain('all_stories');
      expect(await load({ completedStories: read(storyIds.slice(1)) })).not.toContain('all_stories');
    });

    it('regression: a streak that has lapsed since keeps its badges', async () => {
      const save = { streakCount: 35, lastActiveDate: dayKey(new Date(2026, 11, 3)) };
      expect(await load(save)).toEqual(expect.arrayContaining(['streak_3', 'streak_7', 'streak_30']));
      expect(store()).toMatchObject({ streakCount: 0, bestStreak: 35 });
      expect(await load({ ...save, streakCount: 6 })).toEqual(['streak_3']);
    });
  });

  it('an old save keeps its streak, and the best one its badges prove', async () => {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({
      schemaVersion: 2, activeTrack: 'kmr', tracks: {}, totalXp: 900,
      streakCount: 4, lastActiveDate: dayKey(), earnedBadgeIds: ['streak_3', 'streak_7', 'streak_30'],
    }));
    await store().loadFromStorage();
    expect(store()).toMatchObject({ streakCount: 4, bestStreak: 30 });
  });

  it('entries that are not readable are left out instead of breaking a screen', async () => {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({
      schemaVersion: 2, activeTrack: 'kmr', totalXp: -5, avatarColor: 'orange',
      tracks: { kmr: {
        lessonProgress: { l1_1: { completed: true, score: 900 }, l1_2: null, l1_3: 'x' },
        vocabMastery: { v001: { masteryLevel: 99, nextReviewAt: 'soon', droppedAt: 'once' }, v002: 7 },
        completedStories: { s1: true, s2: 'yes' },
        storyBest: { s1: 140, s2: '80', s3: null, s4: 66.7 },
        lessonDrafts: {
          l1_1: { queue: ['a', 'b', 3], index: 1, missed: [{ id: 'a', pairs: ['x', 1] }, { id: 4 }, null], combo: -2, maxCombo: 'x' },
          l1_2: { queue: ['a', 'b'], index: 2 }, l1_3: { queue: ['a', 'b'], index: 0 }, l1_4: { queue: ['a', 'b'], index: 0.5 },
          l1_5: { queue: 'ab', index: 1 }, l1_6: null,
        },
      } },
    }));
    await store().loadFromStorage();
    expect(store()).toMatchObject({
      totalXp: 0,
      avatarColor: '#E85D00',
      lessonProgress: { l1_1: { lessonId: 'l1_1', completed: true, score: 100 } },
      vocabMastery: { v001: { vocabId: 'v001', masteryLevel: 5 } },
      completedStories: { s1: true },
    });
    expect(store().storyBest).toEqual({ s1: 100, s4: 67 });
    expect(store().lessonDrafts).toEqual({ l1_1: { queue: ['a', 'b'], index: 1, missed: [{ id: 'a', pairs: ['x'] }], combo: 0, maxCombo: 0 } });
    expect(Object.keys(store().lessonProgress)).toEqual(['l1_1']);
    expect(Object.keys(store().vocabMastery)).toEqual(['v001']);
    expect(store().vocabMastery.v001.nextReviewAt).toBeUndefined();
    expect(store().vocabMastery.v001.droppedAt).toBeUndefined();
  });
});

describe('storage that fails', () => {
  const quiet = () => jest.spyOn(console, 'error').mockImplementation(() => {});
  beforeEach(() => {
    jest.spyOn(console, 'log').mockImplementation(() => {});
  });
  /** Runs a load whose retries wait on timers. */
  const load = async () => {
    const done = store().loadFromStorage();
    await jest.advanceTimersByTimeAsync(2000);
    await done;
  };
  const saveSomething = async () => {
    store().completeLesson('l1_1', 100, 15, 0);
    await store().saveToStorage();
    return (await AsyncStorage.getItem(STORAGE_KEY))!;
  };
  const relaunch = () => useProgressStore.setState({ ...useProgressStore.getInitialState() });

  it('a read that fails for a moment is tried again', async () => {
    await saveSomething();
    relaunch();
    jest.mocked(AsyncStorage.getItem).mockRejectedValueOnce(new Error('busy'));
    await load();
    expect(store()).toMatchObject({ hydrated: true, loadError: false, totalXp: 15 });
  });

  it('regression: progress that cannot be read is never saved over, and a retry brings it back', async () => {
    const saved = await saveSomething();
    relaunch();
    quiet();
    const failure = new Error('disk');
    jest.mocked(AsyncStorage.getItem).mockRejectedValueOnce(failure).mockRejectedValueOnce(failure).mockRejectedValueOnce(failure);
    await load();
    expect(store()).toMatchObject({ hydrated: false, loadError: true });
    store().setAvatar('star', '#112233');
    await store().saveToStorage();
    expect(await AsyncStorage.getItem(STORAGE_KEY)).toBe(saved);
    await load();
    expect(store()).toMatchObject({ hydrated: true, loadError: false, totalXp: 15, avatarIcon: 'sunny' });
  });

  it('damaged text is put aside before the app starts empty', async () => {
    const damaged = (await saveSomething()).slice(0, -5);
    await AsyncStorage.setItem(STORAGE_KEY, damaged);
    await load();
    expect(store()).toMatchObject({ hydrated: true, recovery: 'empty', totalXp: 0 });
    store().completeLesson('l1_2', 100, 15, 0);
    await store().saveToStorage();
    expect(await AsyncStorage.getItem(PROGRESS_DAMAGED_KEY)).toBe(damaged);
    await load();
    expect(store()).toMatchObject({ recovery: null, totalXp: 15 });
  });

  it('damaged text falls back to the copy from before the v2 update', async () => {
    await AsyncStorage.setItem(PROGRESS_BACKUP_KEY, JSON.stringify({
      totalXp: 250, lessonProgress: { l1_1: { lessonId: 'l1_1', completed: true, score: 100 } },
    }));
    await AsyncStorage.setItem(STORAGE_KEY, '{"schemaVersion":2,');
    await load();
    expect(store()).toMatchObject({ recovery: 'backup', totalXp: 250 });
    expect(store().isLessonCompleted('l1_1')).toBe(true);
  });

  it('damaged text that cannot be put aside stays where it is', async () => {
    await AsyncStorage.setItem(STORAGE_KEY, '{not json');
    relaunch();
    quiet();
    jest.mocked(AsyncStorage.setItem).mockRejectedValueOnce(new Error('full'));
    await load();
    expect(store()).toMatchObject({ hydrated: false, loadError: true });
    expect(await AsyncStorage.getItem(STORAGE_KEY)).toBe('{not json');
  });
});

describe('reset', () => {
  it('clears progress in both varieties, every copy of it, and stays on the current one', async () => {
    store().completeLesson('l1_1', 100, 15, 12);
    store().setActiveTrack('ckb');
    store().recordRapidFire({ right: 12, maxCombo: 12 });
    await store().saveToStorage();
    await AsyncStorage.multiSet([[RAPID_FIRE_HIGHSCORE_KEY, '40'], [PROGRESS_BACKUP_KEY, '{}'], [PROGRESS_DAMAGED_KEY, '{']]);
    expect(await store().resetProgress()).toBe(true);

    const check = () => {
      expect(store()).toMatchObject({
        activeTrack: 'ckb', totalXp: 0, dailyXp: 0, streakCount: 0, streakRun: 0, bestStreak: 0, lastActiveDate: null,
        maxComboEver: 0, rapidFireBest: {}, earnedBadgeIds: [], lessonProgress: {}, vocabMastery: {}, completedStories: {},
        storyBest: {}, lessonDrafts: {},
      });
      expect(earnedBadgeSet(store()).size).toBe(0);
    };
    check();
    await store().loadFromStorage();
    check();
    expect((await AsyncStorage.getAllKeys())).toEqual([STORAGE_KEY]);
    expect((await storedJson()).tracks.kmr.lessonProgress).toEqual({});
  });

  it('says so when nothing could be erased, and leaves the progress alone', async () => {
    store().completeLesson('l1_1', 100, 15, 0);
    await store().saveToStorage();
    jest.spyOn(console, 'error').mockImplementation(() => {});
    jest.mocked(AsyncStorage.multiRemove).mockRejectedValueOnce(new Error('locked'));
    expect(await store().resetProgress()).toBe(false);
    expect(store().totalXp).toBe(15);
    jest.mocked(AsyncStorage.setItem).mockRejectedValueOnce(new Error('locked'));
    expect(await store().resetProgress()).toBe(false);
    expect(store().totalXp).toBe(15);
    await store().loadFromStorage();
    expect(store().totalXp).toBe(15);
  });
});

describe('the reset of one track', () => {
  const draft = { queue: ['a', 'b'], index: 1, missed: [], combo: 1, maxCombo: 1 };
  /** Something of every kind in both tracks, with Sorani active. */
  const learnBoth = async () => {
    store().setDisplayName('Zîn');
    for (const [track, lesson, story] of [['kmr', 'l1_1', 's1'], ['ckb', 'ckb-l1_1', 'ckb-s1']] as const) {
      store().setActiveTrack(track);
      store().completeLesson(lesson, 100, 15, 4);
      store().updateVocabMastery(getTrack(track).content.vocabulary[0].id, true);
      store().recordStoryQuiz(story, { percent: 100, passed: true });
      store().saveLessonDraft(`${lesson}x`, draft);
      store().recordRapidFire({ right: 9, maxCombo: 4 });
    }
    await store().saveToStorage();
  };
  const ofBoth = () => {
    const { totalXp, currentLevel, streakRun, bestStreak, lastActiveDate, dailyXp, maxComboEver, displayName, rapidFireXpDate } = store();
    return { totalXp, currentLevel, streakRun, bestStreak, lastActiveDate, dailyXp, maxComboEver, displayName, rapidFireXpDate, badges: [...earnedBadgeSet(store())].sort() };
  };

  it.each([['kmr', 'ckb'], ['ckb', 'kmr']] as const)('erases %s alone, on screen and on disk', async (track, other) => {
    await learnBoth();
    await AsyncStorage.multiSet([[RAPID_FIRE_HIGHSCORE_KEY, '40'], [PROGRESS_BACKUP_KEY, '{}'], [PROGRESS_DAMAGED_KEY, '{']]);
    const shared = ofBoth();
    const kept = (await storedJson()).tracks[other];
    expect([hasTrackProgress(store(), track), hasTrackProgress(store(), other)]).toEqual([true, true]);
    expect(await store().resetTrack(track)).toBe(true);
    for (const reload of [false, true]) {
      if (reload) await store().loadFromStorage();
      expect(store().activeTrack).toBe('ckb');
      expect(ofBoth()).toEqual(shared);
      // The old record belongs to Kurmanji: it is gone with it, and joins it when it stays.
      expect(store().rapidFireBest).toEqual(track === 'kmr' ? { ckb: 9 } : { kmr: reload ? 40 : 9 });
      expect([hasTrackProgress(store(), track), hasTrackProgress(store(), other)]).toEqual([false, true]);
    }
    const { tracks } = await storedJson();
    expect(tracks[track]).toEqual({ lessonProgress: {}, vocabMastery: {}, completedStories: {}, storyBest: {}, lessonDrafts: {} });
    expect(tracks[other]).toEqual(kept);
    expect(await AsyncStorage.getItem(PROGRESS_BACKUP_KEY)).toBe(track === 'kmr' ? null : '{}');
    expect(await AsyncStorage.getItem(PROGRESS_DAMAGED_KEY)).toBe('{');
  });

  it('says so when it could not be erased, and changes nothing', async () => {
    await learnBoth();
    const before = JSON.stringify(store());
    jest.spyOn(console, 'error').mockImplementation(() => {});
    jest.mocked(AsyncStorage.setItem).mockRejectedValueOnce(new Error('locked'));
    expect(await store().resetTrack('ckb')).toBe(false);
    expect(JSON.stringify(store())).toBe(before);
    // The older copies may be all that is left on disk, so they go last.
    await AsyncStorage.multiSet([[RAPID_FIRE_HIGHSCORE_KEY, '40'], [PROGRESS_BACKUP_KEY, '{}']]);
    jest.mocked(AsyncStorage.setItem).mockRejectedValueOnce(new Error('locked'));
    expect(await store().resetTrack('kmr')).toBe(false);
    expect(JSON.stringify(store())).toBe(before);
    expect(await AsyncStorage.getItem(PROGRESS_BACKUP_KEY)).toBe('{}');
    expect(await AsyncStorage.getItem(RAPID_FIRE_HIGHSCORE_KEY)).toBe('40');
    // Progress that could not be read yet must not be saved over.
    useProgressStore.setState({ hydrated: false });
    expect(await store().resetTrack('ckb')).toBe(false);
  });
});

describe('a switch of variety while one track is being erased', () => {
  it.each(['kmr', 'ckb'] as const)('still erases %s and nothing else', async (track) => {
    const lessons = { kmr: 'l1_1', ckb: 'ckb-l1_1' };
    for (const id of ['kmr', 'ckb'] as const) {
      store().setActiveTrack(id);
      store().completeLesson(lessons[id], 100, 15, 0);
    }
    await store().saveToStorage();
    const erasing = store().resetTrack(track);
    store().setActiveTrack('kmr');
    expect(await erasing).toBe(true);
    const other = track === 'kmr' ? 'ckb' : 'kmr';
    for (const reload of [false, true]) {
      if (reload) await store().loadFromStorage();
      expect(store().activeTrack).toBe('kmr');
      expect([hasTrackProgress(store(), track), hasTrackProgress(store(), other)]).toEqual([false, true]);
    }
    const { tracks } = await storedJson();
    expect([Object.keys(tracks[track].lessonProgress), Object.keys(tracks[other].lessonProgress)]).toEqual([[], [lessons[other]]]);
  });
});

describe('lessons left halfway and story results', () => {
  const draft = { queue: ['a', 'b'], index: 1, missed: [], combo: 1, maxCombo: 1 };

  it('belong to their track and survive a restart', async () => {
    store().saveLessonDraft('l1_1', draft);
    store().recordStoryQuiz('s1', { percent: 50, passed: false });
    store().setActiveTrack('ckb');
    expect(store()).toMatchObject({ lessonDrafts: {}, storyBest: {} });
    await store().saveToStorage();
    await store().loadFromStorage();
    store().setActiveTrack('kmr');
    expect(store()).toMatchObject({ lessonDrafts: { l1_1: draft }, storyBest: { s1: 50 }, completedStories: {} });
    // They earn and count for nothing by themselves.
    expect(store().totalXp).toBe(0);
  });

  it('a draft goes when its lesson is finished or started over, and no other with it', () => {
    store().saveLessonDraft('l1_1', draft);
    store().saveLessonDraft('l1_2', draft);
    store().saveLessonDraft('l1_3', draft);
    store().completeLesson('l1_1', 100, 15, 0);
    store().saveLessonDraft('l1_2', null);
    expect(Object.keys(store().lessonDrafts)).toEqual(['l1_3']);
  });

  it('a worse result never replaces the best, and each says what it was before', () => {
    expect(store().recordStoryQuiz('s1', { percent: 67, passed: true })).toMatchObject({ bestBefore: null, xpAwarded: STORY_XP });
    expect(store().recordStoryQuiz('s1', { percent: 0, passed: false })).toMatchObject({ bestBefore: 67, xpAwarded: 0 });
    expect(store().recordStoryQuiz('s1', { percent: 100, passed: true })).toMatchObject({ bestBefore: 67, xpAwarded: 0 });
    expect(store().storyBest).toEqual({ s1: 100 });
    expect(store().completedStories).toEqual({ s1: true });
  });

  it('a story passed before results were kept never gets a failed run as its best', () => {
    store().markStoryComplete('s1');
    expect(store().recordStoryQuiz('s1', { percent: 33, passed: false })).toMatchObject({ bestBefore: null });
    expect(store().storyBest).toEqual({});
    expect(store().recordStoryQuiz('s1', { percent: 67, passed: true })).toMatchObject({ bestBefore: null });
    expect(store().storyBest).toEqual({ s1: 67 });
  });
});

describe('tracks', () => {
  it('plays every real Sorani lesson through the store', () => {
    store().setActiveTrack('ckb');
    const { courses, vocabulary, getLessonTeachCards } = getTrack('ckb').content;
    const known = new Set(vocabulary.map((v) => v.id));
    const lessons = courses.flatMap((c) => c.units.flatMap((u) => u.lessons));
    const badges: string[] = [];
    let taughtWords = 0;
    lessons.forEach((lesson) => {
      expect(isLessonUnlocked(lesson.id, store().isLessonPassed, courses)).toBe(true);
      const cards = getLessonTeachCards(lesson.id).map((card) => ({ ku: card.ku, gloss: card.en }));
      taughtWords += cards.filter((card) => vocabIdsForKurdish(card.ku, vocabulary, card.gloss).length > 0).length;
      const res = store().completeLesson(lesson.id, 100, 15, 0, { taught: cards, missed: [] });
      expect(res.xpAwarded).toBe(15);
      badges.push(...res.newBadgeIds);
      cards.flatMap((card) => vocabIdsForKurdish(card.ku, vocabulary, card.gloss))
        .forEach((id) => expect(store().vocabMastery[id]).toMatchObject({ masteryLevel: 1 }));
    });
    expect(badges).toEqual(expect.arrayContaining(['first_lesson', 'ten_lessons', 'all_lessons', 'perfect_lesson']));
    const deck = Object.keys(store().vocabMastery);
    expect(deck.filter((id) => !known.has(id))).toEqual([]);
    expect(deck.length > 0).toBe(taughtWords > 0);
    setNow(2026, 12, 11, 7);
    expect(store().getDueVocabIds()).toHaveLength(deck.length);
  });

  it('feeds a Sorani lesson\'s words into the Sorani deck only', () => {
    store().setActiveTrack('ckb');
    const [wolf, dog, cat] = ['ckb-v073', 'ckb-v074', 'ckb-v080']
      .map((id) => getTrack('ckb').content.vocabulary.find((v) => v.id === id)!.wordKu);
    store().completeLesson('ckb-lesson', 100, 15, 0, { taught: [wolf, dog], missed: [cat] });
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
