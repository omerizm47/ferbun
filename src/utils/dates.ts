/**
 * Local calendar-day helpers.
 *
 * Progress stores days as `Date#toDateString()` keys ("Thu Dec 10 2026"), a
 * format already on users' devices, so it is kept. Streaks and daily goals are
 * about *calendar days in the learner's own timezone*, never elapsed hours:
 * practising at 09:00 on Monday and 23:00 on Tuesday is a 2-day streak.
 */

const MONTHS: Record<string, number> = {
  Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5,
  Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11,
};

/** Day key for a moment (local time). */
export function dayKey(d: Date = new Date()): string {
  return d.toDateString();
}

/**
 * Parse a stored day key back to local midnight. Parsed by hand: the
 * toDateString format is not one the spec requires `Date.parse` to accept, so
 * engines may disagree. Falls back to `new Date()` for any other legacy format.
 */
export function parseDayKey(key: string | null | undefined): Date | null {
  if (!key) return null;
  const m = /^[A-Za-z]{3} ([A-Za-z]{3}) (\d{1,2}) (\d{4})$/.exec(key.trim());
  if (m && m[1] in MONTHS) {
    return new Date(Number(m[3]), MONTHS[m[1]], Number(m[2]));
  }
  const d = new Date(key);
  if (isNaN(d.getTime())) return null;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/**
 * Whole calendar days from the stored day `fromKey` to `to` (local time).
 * 0 = same day, 1 = yesterday → today, negative = the stored day is in the
 * future (device clock moved backwards). null when the key is unreadable.
 * Math.round absorbs the 23h/25h days around daylight-saving changes.
 */
export function calendarDaysSince(fromKey: string | null | undefined, to: Date = new Date()): number | null {
  const from = parseDayKey(fromKey);
  if (!from) return null;
  const toDay = new Date(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((toDay.getTime() - from.getTime()) / 86_400_000);
}

/** The day key `days` calendar days after `key` (before it when negative); null when the key is unreadable. */
export function shiftDayKey(key: string, days: number): string | null {
  const from = parseDayKey(key);
  return from && dayKey(new Date(from.getFullYear(), from.getMonth(), from.getDate() + days));
}

/** The first moment of the next local day. */
export function startOfTomorrow(now: Date = new Date()): Date {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
}
