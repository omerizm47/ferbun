import { calendarDaysSince, dayKey, parseDayKey } from '../src/utils/dates';
import { nextStreak, validStreak } from '../src/stores/progressStore';

const at = (y: number, m: number, d: number, h = 12, min = 0) => new Date(y, m - 1, d, h, min);

describe('day keys', () => {
  it('round-trips toDateString keys to local midnight', () => {
    const d = at(2026, 12, 10, 23, 59);
    const parsed = parseDayKey(dayKey(d))!;
    expect(parsed.getFullYear()).toBe(2026);
    expect(parsed.getMonth()).toBe(11);
    expect(parsed.getDate()).toBe(10);
    expect(parsed.getHours()).toBe(0);
  });

  it('parses single-digit days and returns null for garbage', () => {
    expect(parseDayKey('Tue Dec 01 2026')!.getDate()).toBe(1);
    expect(parseDayKey('not a date')).toBeNull();
    expect(parseDayKey(null)).toBeNull();
  });

  it('counts calendar days, not elapsed hours', () => {
    const yesterday = dayKey(at(2026, 12, 10, 8));
    expect(calendarDaysSince(yesterday, at(2026, 12, 11, 0, 5))).toBe(1);
    expect(calendarDaysSince(yesterday, at(2026, 12, 11, 23, 55))).toBe(1);
    expect(calendarDaysSince(yesterday, at(2026, 12, 12, 9))).toBe(2);
    expect(calendarDaysSince(dayKey(at(2026, 12, 12)), at(2026, 12, 11))).toBe(-1);
  });

  it('crosses month and year boundaries', () => {
    expect(calendarDaysSince(dayKey(at(2026, 12, 31)), at(2027, 1, 1))).toBe(1);
    expect(calendarDaysSince(dayKey(at(2028, 2, 28)), at(2028, 3, 1))).toBe(2); // leap year
  });
});

describe('streak rules', () => {
  const mon = dayKey(at(2026, 12, 7, 9));

  it('regression: practising the next day in the afternoon/evening continues the streak', () => {
    // The old rule counted 36 hours from midnight, so anything after 12:00 broke it.
    for (const hour of [0, 9, 12, 13, 18, 23]) {
      expect(nextStreak(4, mon, at(2026, 12, 8, hour)).streakCount).toBe(5);
    }
  });

  it('same day does not change the streak', () => {
    expect(nextStreak(4, mon, at(2026, 12, 7, 22))).toEqual({ streakCount: 4, lastActiveDate: mon });
  });

  it('a missed day restarts the streak at 1', () => {
    expect(nextStreak(9, mon, at(2026, 12, 9, 8))).toEqual({ streakCount: 1, lastActiveDate: dayKey(at(2026, 12, 9)) });
  });

  it('first activity ever starts at 1', () => {
    expect(nextStreak(0, null, at(2026, 12, 7))).toEqual({ streakCount: 1, lastActiveDate: mon });
  });

  it('a clock moved backwards never inflates or breaks the streak', () => {
    const future = dayKey(at(2026, 12, 10));
    expect(nextStreak(6, future, at(2026, 12, 9, 10))).toEqual({ streakCount: 6, lastActiveDate: future });
    expect(validStreak(6, future, at(2026, 12, 9, 10))).toBe(6);
  });

  it('displayed streak is kept through yesterday and broken after a missed day', () => {
    expect(validStreak(5, mon, at(2026, 12, 7, 23))).toBe(5);
    expect(validStreak(5, mon, at(2026, 12, 8, 23, 59))).toBe(5);
    expect(validStreak(5, mon, at(2026, 12, 9, 0, 1))).toBe(0);
  });
});

describe('daylight saving time', () => {
  it('runs in a DST timezone (see jest.globalSetup.js)', () => {
    expect(new Date(2026, 2, 7, 12).getTimezoneOffset()).not.toBe(new Date(2026, 2, 9, 12).getTimezoneOffset());
  });

  it('a 23-hour or 25-hour day still counts as one day', () => {
    // Spring forward: 2026-03-08 has 23 hours. Fall back: 2026-11-01 has 25 hours.
    expect(calendarDaysSince(dayKey(new Date(2026, 2, 7, 22)), new Date(2026, 2, 8, 23))).toBe(1);
    expect(calendarDaysSince(dayKey(new Date(2026, 2, 8, 1)), new Date(2026, 2, 9, 0, 30))).toBe(1);
    expect(calendarDaysSince(dayKey(new Date(2026, 9, 31, 22)), new Date(2026, 10, 1, 23))).toBe(1);
    expect(nextStreak(3, dayKey(new Date(2026, 2, 7, 23)), new Date(2026, 2, 8, 23, 30)).streakCount).toBe(4);
    expect(nextStreak(3, dayKey(new Date(2026, 9, 31, 23)), new Date(2026, 10, 1, 0, 30)).streakCount).toBe(4);
  });
});
