import { calendarDaysSince, dayKey, parseDayKey, shiftDayKey, startOfTomorrow } from '../src/utils/dates';
import { StreakRecord, nextStreak, streakStatus, validStreak } from '../src/stores/streak';

const at = (y: number, m: number, d: number, h = 12, min = 0) => new Date(y, m - 1, d, h, min);
const record = (run: number, lastActiveDate: string | null, more: Partial<StreakRecord> = {}): StreakRecord => ({
  run, lastActiveDate, forgivenDay: null, before: null, ...more,
});
/** A learner who practised on each of these December days, in this order. */
const practise = (days: number[], start = record(0, null)) =>
  days.reduce((r, day) => nextStreak(r, at(2026, 12, day)), start);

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

  it('moves a key by days, and finds the next midnight', () => {
    expect(shiftDayKey(dayKey(at(2026, 12, 31)), 1)).toBe(dayKey(at(2027, 1, 1)));
    expect(shiftDayKey(dayKey(at(2028, 3, 1)), -1)).toBe(dayKey(at(2028, 2, 29)));
    expect(shiftDayKey('not a date', 1)).toBeNull();
    expect(startOfTomorrow(at(2026, 12, 31, 23, 59))).toEqual(at(2027, 1, 1, 0));
    expect(startOfTomorrow(new Date(2026, 2, 8, 0, 30))).toEqual(new Date(2026, 2, 9)); // 23-hour day
  });
});

describe('streak rules', () => {
  const mon = dayKey(at(2026, 12, 7, 9));

  it('regression: practising the next day in the afternoon/evening continues the streak', () => {
    // The old rule counted 36 hours from midnight, so anything after 12:00 broke it.
    for (const hour of [0, 9, 12, 13, 18, 23]) {
      expect(nextStreak(record(4, mon), at(2026, 12, 8, hour)).run).toBe(5);
    }
  });

  it('same day does not change the streak', () => {
    expect(nextStreak(record(4, mon), at(2026, 12, 7, 22))).toEqual(record(4, mon));
  });

  it('two missed days restart the streak at 1', () => {
    expect(nextStreak(record(9, mon), at(2026, 12, 10, 8))).toMatchObject({ run: 1, lastActiveDate: dayKey(at(2026, 12, 10)) });
  });

  it('first activity ever starts at 1', () => {
    expect(nextStreak(record(0, null), at(2026, 12, 7))).toEqual(record(1, mon));
  });

  it('a clock one day back (a flight west) neither inflates nor breaks the streak', () => {
    const tomorrow = dayKey(at(2026, 12, 10));
    expect(nextStreak(record(6, tomorrow), at(2026, 12, 9, 10))).toEqual(record(6, tomorrow));
    expect(validStreak(record(6, tomorrow), at(2026, 12, 9, 10))).toBe(6);
  });
});

describe('the forgiven day', () => {
  const mon = dayKey(at(2026, 12, 7));

  it('tells the learner where they stand, day by day', () => {
    const r = record(5, mon);
    expect(streakStatus(r, at(2026, 12, 7, 23))).toEqual({ kind: 'done', count: 5, forgaveYesterday: false });
    expect(streakStatus(r, at(2026, 12, 8, 23, 59))).toEqual({ kind: 'due', count: 5, forgaveYesterday: false });
    expect(streakStatus(r, at(2026, 12, 9, 0, 1))).toEqual({ kind: 'rescue', count: 5, forgaveYesterday: false });
    expect(streakStatus(r, at(2026, 12, 10, 0, 1))).toEqual({ kind: 'none', count: 0, forgaveYesterday: false });
    expect(streakStatus(record(0, null), at(2026, 12, 7))).toEqual({ kind: 'none', count: 0, forgaveYesterday: false });
  });

  it('carries the streak over one missed day, which itself is not counted', () => {
    const r = nextStreak(record(5, mon), at(2026, 12, 9));
    expect(r).toMatchObject({ run: 6, forgivenDay: dayKey(at(2026, 12, 8)) });
    expect(streakStatus(r, at(2026, 12, 9, 20))).toEqual({ kind: 'done', count: 6, forgaveYesterday: true });
    expect(streakStatus(r, at(2026, 12, 10))).toEqual({ kind: 'due', count: 6, forgaveYesterday: false });
  });

  it('is given at most once in seven days', () => {
    // Missed the 8th (forgiven) and the 14th, six days later.
    expect(practise([7, 9, 10, 11, 12, 13, 15]).run).toBe(1);
    // Missed the 8th and the 15th, seven days later.
    expect(practise([7, 9, 10, 11, 12, 13, 14, 16]).run).toBe(8);
  });

  it('cannot turn practice every other day into a streak', () => {
    expect(practise([1, 3, 5, 7, 9, 11, 13, 15]).run).toBeLessThanOrEqual(2);
  });

  it('is not used up by one that a wrong clock dated ahead, and stays used up through a wrong date', () => {
    expect(nextStreak(record(5, mon, { forgivenDay: dayKey(at(2026, 12, 20)) }), at(2026, 12, 9)).run).toBe(6);
    // The 6th was forgiven. One day of practice is dated the 25th, then the 10th is missed.
    const back = practise([5, 7, 8, 25, 9]);
    expect(back.run).toBe(4);
    expect(nextStreak(back, at(2026, 12, 11)).run).toBe(1);
  });

  it('covers a flight across the date line', () => {
    // Practice on the 10th in Los Angeles, landing in Auckland on the 12th.
    expect(practise([9, 10, 12]).run).toBe(3);
  });
});

describe('a clock that was wrong', () => {
  const days20 = record(20, dayKey(at(2026, 12, 10)));

  it('opening the app under it changes nothing: the streak is worked out from what is stored', () => {
    expect(validStreak(days20, at(2026, 12, 20))).toBe(0);
    expect(validStreak(days20, at(2026, 12, 11))).toBe(20);
  });

  it('practice dated days ahead does not cost the streak once the clock is right again', () => {
    const ahead = nextStreak(days20, at(2026, 12, 25));
    expect(ahead.run).toBe(1);
    expect(validStreak(ahead, at(2026, 12, 11))).toBe(21);
    const back = nextStreak(ahead, at(2026, 12, 11));
    expect(back.run).toBe(21);
    expect(nextStreak(back, at(2026, 12, 12)).run).toBe(22);
  });

  it('a date far ahead does not freeze the count until that day comes', () => {
    let r = record(4, dayKey(at(2027, 6, 1)));
    r = nextStreak(r, at(2026, 12, 11));
    expect(r).toMatchObject({ run: 5, lastActiveDate: dayKey(at(2026, 12, 11)) });
    expect(practise([12, 13], r).run).toBe(7);
    expect(validStreak(r, at(2026, 12, 16))).toBe(0); // and it can end again
  });

  it('a clock set back for a while does not end the streak when it is corrected', () => {
    const behind = nextStreak(days20, at(2026, 11, 2));
    expect(behind.run).toBe(21);
    expect(validStreak(behind, at(2026, 12, 11))).toBe(21);
    expect(nextStreak(behind, at(2026, 12, 11)).run).toBe(21);
  });

  it('gives no streak back that really ended', () => {
    const restarted = practise([20, 21, 22], days20);
    expect(restarted.run).toBe(3);
    expect(validStreak(restarted, at(2026, 12, 26))).toBe(0);
    expect(nextStreak(restarted, at(2026, 12, 26)).run).toBe(1);
  });

  describe('after an earlier jump in the calendar', () => {
    /** 40 days up to December 10th, the 1st forgiven. */
    const forgiven = practise([2, 3, 4, 5, 6, 7, 8, 9, 10], record(31, dayKey(at(2026, 11, 30))));
    /** 28 days up to December 1st, over for good, and a new start on the 7th. */
    const startedAgain = (...days: number[]) => practise([7, ...days], record(28, dayKey(at(2026, 12, 1))));

    it('regression: a forgiven day does not make a clock set back cost the streak', () => {
      expect(forgiven.run).toBe(40);
      for (const wrong of [at(2026, 12, 5), at(2026, 12, 8), at(2026, 11, 1), at(2020, 1, 1)]) {
        expect(validStreak(forgiven, wrong)).toBe(40);
        const behind = nextStreak(forgiven, wrong);
        expect(behind.run).toBe(41);
        expect(validStreak(behind, at(2026, 12, 11))).toBe(41);
        expect(practise([11, 12], behind).run).toBe(42);
      }
    });

    it('a clock that stays behind for weeks does not cost it either', () => {
      let r = forgiven;
      for (let day = 1; day <= 20; day++) r = nextStreak(r, at(2026, 1, day));
      expect(r.run).toBe(60);
      expect(practise([31], r).run).toBe(61);
    });

    it('nor does one that is wrong twice', () => {
      const once = practise([25, 11], forgiven);
      expect(once.run).toBe(41);
      expect(practise([26, 12], once).run).toBe(42);
      expect(practise([12], nextStreak(once, at(2026, 11, 3))).run).toBe(42);
      // Set back, and before it was put right set back further.
      const twice = nextStreak(nextStreak(forgiven, at(2026, 12, 4)), at(2026, 1, 1));
      expect(twice.run).toBe(42);
      expect(practise([12, 13], twice).run).toBe(43);
    });

    it('regression: a clock one or two days ahead for a day gives the streak back the next day', () => {
      // Practice on the 11th, dated the 13th. Dated the 12th it is a forgiven day.
      const ahead = nextStreak(forgiven, at(2026, 12, 13));
      expect(ahead.run).toBe(1);
      expect(streakStatus(ahead, at(2026, 12, 12))).toMatchObject({ kind: 'due', count: 41 });
      expect(practise([12, 13, 14], ahead).run).toBe(44);
    });

    it('a flight west on the day of a new start leaves it a new start', () => {
      expect(validStreak(startedAgain(), at(2026, 12, 6))).toBe(1);
    });

    it('regression: a streak that ended is not added to a new one that has lasted', () => {
      const tenDays = startedAgain(8, 9, 10, 11, 12, 13, 14, 15, 16);
      expect(tenDays.run).toBe(10);
      for (let day = 1; day <= 14; day++) {
        const wrong = nextStreak(tenDays, at(2026, 12, day));
        expect(wrong.run).toBe(11);
        expect(nextStreak(wrong, at(2026, 12, 17)).run).toBe(11);
      }
    });

    it('days practised count only as far as the calendar has room for them', () => {
      // Five days in the new run, but on the 2nd only one can have passed, on the 3rd two.
      const fiveDays = startedAgain(8, 9, 10, 11);
      for (const day of [2, 3]) {
        const wrong = nextStreak(fiveDays, at(2026, 12, day));
        expect(wrong.run).toBe(29);
        expect(nextStreak(wrong, at(2026, 12, 12)).run).toBe(6);
      }
      expect(nextStreak(fiveDays, at(2026, 12, 4)).run).toBe(6);
    });

    it('the longer run is the one that is kept', () => {
      const longerNow = practise([7, 8, 9, 10, 11], record(1, dayKey(at(2026, 12, 1))));
      expect(nextStreak(longerNow, at(2026, 12, 2)).run).toBe(6);
    });

    it('a clock that was ahead for long and is right again covers no later break', () => {
      let r = nextStreak(record(20, dayKey(at(2027, 1, 9))), at(2026, 12, 10));
      for (let day = 11; day <= 50; day++) r = nextStreak(r, at(2026, 12, day));
      expect(r).toMatchObject({ run: 61, before: null });
      for (let later = 53; later <= 120; later++) expect(validStreak(r, at(2026, 12, later))).toBe(0);
    });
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
    expect(nextStreak(record(3, dayKey(new Date(2026, 2, 7, 23))), new Date(2026, 2, 8, 23, 30)).run).toBe(4);
    expect(nextStreak(record(3, dayKey(new Date(2026, 9, 31, 23))), new Date(2026, 10, 1, 0, 30)).run).toBe(4);
  });
});
