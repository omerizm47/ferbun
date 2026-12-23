import { ALL_BADGES } from '../src/data/badges';
import { TrackSnapshot, badgeCounts, computeBadges, getBadgeProgress, isStoryCollection } from '../src/utils/badges';

const track = (more: Partial<TrackSnapshot> = {}): TrackSnapshot => ({
  lessonProgress: {}, vocabMastery: {}, completedStories: {}, totalLessons: 40, totalStories: 14, ...more,
});
const lessons = (n: number, score = 80) =>
  Object.fromEntries(Array.from({ length: n }, (_, i) => [`l${i}`, { completed: true, score }]));
const words = (n: number, masteryLevel: number) =>
  Object.fromEntries(Array.from({ length: n }, (_, i) => [`v${masteryLevel}-${i}`, { masteryLevel }]));
const stories = (n: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`s${i}`, true]));

describe('badge progress', () => {
  it('covers every badge in the catalogue', () => {
    const counts = badgeCounts({ tracks: [track()], streakCount: 0 });
    expect([...counts.keys()].sort()).toEqual(ALL_BADGES.map((b) => b.id).sort());
    expect(getBadgeProgress({ tracks: [track()], streakCount: 0 }, new Set()).map((b) => b.def)).toEqual(ALL_BADGES);
  });

  it('shows how far a locked badge is, summed over both varieties', () => {
    const p = {
      tracks: [
        track({ lessonProgress: lessons(5), vocabMastery: { ...words(7, 4), ...words(20, 3) }, completedStories: stories(3) }),
        track({ lessonProgress: lessons(2), vocabMastery: words(5, 5), totalStories: 1, hasStoryCollection: false }),
      ],
      streakCount: 2,
      maxComboEver: 6,
    };
    const progress = new Map(getBadgeProgress(p, computeBadges(p)).map((b) => [b.def.id, `${b.current}/${b.target} ${b.earned}`]));
    expect(progress.get('ten_lessons')).toBe('7/10 false');
    expect(progress.get('all_lessons')).toBe('5/40 false');
    expect(progress.get('vocab_10_mastered')).toBe('10/10 true');
    expect(progress.get('vocab_50_mastered')).toBe('12/50 false');
    expect(progress.get('streak_7')).toBe('2/7 false');
    expect(progress.get('combo_master')).toBe('6/10 false');
    expect(progress.get('all_stories')).toBe('3/14 false');
    expect(progress.get('perfect_lesson')).toBe('0/1 false');
  });

  it('a badge once earned reads as full even when its count has dropped', () => {
    const [streak] = getBadgeProgress({ tracks: [track()], streakCount: 1 }, new Set(['streak_7'])).filter((b) => b.def.id === 'streak_7');
    expect(streak).toMatchObject({ earned: true, current: 7, target: 7 });
  });

  it('lessons that were skipped or not finished do not count', () => {
    const skipped = Object.fromEntries(Object.keys(lessons(40)).map((id) => [id, { completed: false, score: 0, skipped: true }]));
    expect(computeBadges({ tracks: [track({ lessonProgress: skipped })], streakCount: 0 }).size).toBe(0);
  });
});

describe('finishing a variety', () => {
  it('one finished variety is enough, however far the other one is', () => {
    const p = { tracks: [track({ lessonProgress: lessons(3) }), track({ lessonProgress: lessons(12), totalLessons: 12 })], streakCount: 0 };
    expect(computeBadges(p).has('all_lessons')).toBe(true);
  });

  it('all stories needs a real collection of them', () => {
    const only = (hasStoryCollection: boolean) =>
      computeBadges({ tracks: [track({ completedStories: stories(1), totalStories: 1, hasStoryCollection })], streakCount: 0 });
    expect(only(false).has('first_story')).toBe(true);
    expect(only(false).has('all_stories')).toBe(false);
    expect(only(true).has('all_stories')).toBe(true);
    expect(isStoryCollection(1, 'in_progress')).toBe(false);
    expect(isStoryCollection(10, 'in_progress')).toBe(true);
    expect(isStoryCollection(3, 'complete')).toBe(true);
    expect(isStoryCollection(0, 'complete')).toBe(false);
  });

  it('a variety with nothing in it neither earns nor blocks a badge', () => {
    const empty = track({ totalLessons: 0, totalStories: 0 });
    expect(computeBadges({ tracks: [empty], streakCount: 0 }).size).toBe(0);
    const p = { tracks: [empty, track({ lessonProgress: lessons(40) })], streakCount: 0 };
    expect(computeBadges(p).has('all_lessons')).toBe(true);
  });
});
