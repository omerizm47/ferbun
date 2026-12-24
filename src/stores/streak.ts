// Fêrbûn: the streak rules. Pure functions of a stored record and a moment: the
// store applies them, and Home, Profile and the reminders read the answer.
//
// Two things a plain "days since last practice" count gets wrong are handled
// here. A missed day is forgiven once a week. And a phone whose clock was wrong
// for a few days must not cost anyone their streak. The app cannot tell a wrong
// date from a right one, so whenever the record jumps to a day that does not
// follow the last one, the run it leaves is put aside and picked up again once
// the calendar makes sense. After a week of practice the new dates are trusted.

import { calendarDaysSince, dayKey, shiftDayKey } from '../utils/dates';

/** A missed day is forgiven when the previous forgiven one lies at least this many days back. */
export const FORGIVE_EVERY_DAYS = 7;

/**
 * The run put aside at a jump is let go after more days of practice than this.
 * Kept for longer it would only be in the way: a later wrong date could bring
 * back a streak that really ended.
 */
const TRUST_DATES_AFTER_DAYS = 7;

export interface StreakRecord {
  /** Practice days in the run that ended on lastActiveDate. Only practice changes it. */
  run: number;
  lastActiveDate: string | null;
  /** The last missed day that was forgiven. */
  forgivenDay: string | null;
  /** The run that was put aside at the last jump in the calendar. */
  before: StreakBefore | null;
}

export interface StreakBefore {
  run: number;
  lastActiveDate: string;
  /** Where the record's own run went on from at the jump, 0 when it started again. The rest of it was practised since. */
  startedFrom: number;
}

export type StreakKind =
  /** Nothing to keep: never practised, or the streak is over. */
  | 'none'
  /** Practised today. */
  | 'done'
  /** Practised yesterday, today is still open. */
  | 'due'
  /** Yesterday was missed. Practising today still saves the streak, after today it is over. */
  | 'rescue';

export interface StreakStatus {
  kind: StreakKind;
  /** Days to show. 0 when the streak is over. */
  count: number;
  /** Practised today, and yesterday's missed day was forgiven for it. */
  forgaveYesterday: boolean;
}

function canForgive(forgivenDay: string | null, missedDay: Date): boolean {
  const since = calendarDaysSince(forgivenDay, missedDay);
  // A forgiven day in the future was written under a wrong clock.
  return since === null || since < 0 || since >= FORGIVE_EVERY_DAYS;
}

/** The last practice day still carries the streak at `now`: today, yesterday, or the day before with a day to forgive. */
function isAlive(r: StreakRecord, now: Date): boolean {
  const days = calendarDaysSince(r.lastActiveDate, now);
  // One day ahead is an evening flight to the west, not a wrong clock.
  if (days === null || days < -1) return false;
  if (days < 2) return true;
  return days === 2 && canForgive(r.forgivenDay, new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
}

/**
 * The run that was put aside, extended by the days practised since, if it is
 * alive at `now`. Those days were real even if the clock dated them wrongly. When
 * they are more than the calendar has room for they were not, and none counts.
 * The run that is left takes its place, in case today is the wrong date.
 */
function resumeBefore(r: StreakRecord, now: Date): StreakRecord | null {
  if (!r.before || !r.lastActiveDate) return null;
  const passed = calendarDaysSince(r.before.lastActiveDate, now);
  if (passed === null) return null;
  const practised = r.run - r.before.startedFrom;
  // One more than has passed: the day of the jump was practised under both dates.
  const extra = practised <= passed + 1 ? Math.max(0, Math.min(practised, passed)) : 0;
  const run = r.before.run + extra;
  const resumed = {
    run,
    lastActiveDate: shiftDayKey(r.before.lastActiveDate, extra),
    forgivenDay: r.forgivenDay,
    before: { run: r.run, lastActiveDate: r.lastActiveDate, startedFrom: run },
  };
  return isAlive(resumed, now) ? resumed : null;
}

/** The record as it stands at `now`, or null when no streak is running. */
function settle(r: StreakRecord, now: Date): StreakRecord | null {
  const days = calendarDaysSince(r.lastActiveDate, now);
  if (!r.lastActiveDate || days === null || r.run <= 0) return null;
  const alive = isAlive(r, now);
  if (alive && days >= 0) return r;
  const resumed = resumeBefore(r, now);
  if (days > 0) return resumed;
  // Dated ahead of today: the clock was wrong then or is wrong now. The longer run
  // is the one to keep.
  if (resumed && resumed.run > r.run) return resumed;
  if (alive) return r;
  // The count goes on from today, and what was stored stays at hand. For a clock
  // set back twice in a row that is still the run from before the first time.
  const first = r.before;
  const setBackAgain =
    first !== null && first.startedFrom === first.run && (calendarDaysSince(first.lastActiveDate, now) ?? 0) < days;
  return {
    ...r,
    lastActiveDate: shiftDayKey(dayKey(now), -1),
    before: setBackAgain ? first : { run: r.run, lastActiveDate: r.lastActiveDate, startedFrom: r.run },
  };
}

/** Lets go of the run that was put aside once the dates have made sense for long enough. */
function trustDates(r: StreakRecord, now: Date): StreakRecord {
  if (!r.before || r.run - r.before.startedFrom <= TRUST_DATES_AFTER_DAYS) return r;
  // As long as the calendar has not caught up with that run, today may be the wrong date.
  const passed = calendarDaysSince(r.before.lastActiveDate, now);
  return passed !== null && passed <= TRUST_DATES_AFTER_DAYS ? r : { ...r, before: null };
}

/** The record after practising at `now`. */
export function nextStreak(r: StreakRecord, now: Date = new Date()): StreakRecord {
  const today = dayKey(now);
  const current = settle(r, now);
  if (!current) {
    return {
      run: 1,
      lastActiveDate: today,
      forgivenDay: r.forgivenDay,
      before: r.lastActiveDate && r.run > 0 ? { run: r.run, lastActiveDate: r.lastActiveDate, startedFrom: 0 } : null,
    };
  }
  const days = calendarDaysSince(current.lastActiveDate, now) ?? 0;
  if (days <= 0) return current;
  const next = {
    ...current,
    run: current.run + 1,
    lastActiveDate: today,
    forgivenDay: days === 1 ? current.forgivenDay : shiftDayKey(today, -1),
  };
  return trustDates(next, now);
}

/** What to tell the learner about their streak at `now`. */
export function streakStatus(r: StreakRecord, now: Date = new Date()): StreakStatus {
  const current = settle(r, now);
  if (!current) return { kind: 'none', count: 0, forgaveYesterday: false };
  const days = calendarDaysSince(current.lastActiveDate, now) ?? 0;
  const kind = days <= 0 ? 'done' : days === 1 ? 'due' : 'rescue';
  return {
    kind,
    count: current.run,
    forgaveYesterday: kind === 'done' && current.forgivenDay !== null && current.forgivenDay === shiftDayKey(dayKey(now), -1),
  };
}

/** Streak to show at `now`: 0 once it is over. */
export const validStreak = (r: StreakRecord, now: Date = new Date()): number => streakStatus(r, now).count;
