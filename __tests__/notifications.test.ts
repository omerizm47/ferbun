/**
 * Daily reminders: the queue's fire times, the trigger format the real
 * expo-notifications parser expects, and serialisation of overlapping calls.
 */
const mockScheduled: any[] = [];

jest.mock('expo-notifications/build/NotificationScheduler', () => ({ __esModule: true, default: {} }));
jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(async () => {}),
  AndroidImportance: { DEFAULT: 3 },
  IosAuthorizationStatus: { PROVISIONAL: 3 },
  SchedulableTriggerInputTypes: { DATE: 'date' },
  getPermissionsAsync: jest.fn(async () => ({ granted: true })),
  requestPermissionsAsync: jest.fn(async () => ({ granted: true })),
  cancelAllScheduledNotificationsAsync: jest.fn(async () => {
    await new Promise((r) => setTimeout(r, 5));
    mockScheduled.length = 0;
  }),
  scheduleNotificationAsync: jest.fn(async (req: any) => {
    await new Promise((r) => setTimeout(r, 1));
    mockScheduled.push(req);
    return `id-${mockScheduled.length}`;
  }),
}));

import { Platform } from 'react-native';
import {
  REMINDER_QUEUE_DAYS,
  cancelDailyReminder,
  reminderDates,
  scheduleDailyReminder,
  wordOfDay,
} from '../src/utils/notifications';

const { parseTrigger } = jest.requireActual('expo-notifications/build/scheduleNotificationAsync');

beforeEach(() => {
  mockScheduled.length = 0;
});

describe('reminderDates', () => {
  it('includes today when the chosen hour is still ahead', () => {
    const now = new Date(2026, 11, 11, 10, 27);
    const dates = reminderDates(18, now);
    expect(dates).toHaveLength(REMINDER_QUEUE_DAYS);
    expect(dates[0]).toEqual(new Date(2026, 11, 11, 18, 0, 0, 0));
    expect(dates[6]).toEqual(new Date(2026, 11, 17, 18, 0, 0, 0));
  });

  it('starts tomorrow when today\'s time has passed (or is less than a minute away)', () => {
    expect(reminderDates(18, new Date(2026, 11, 11, 19, 0))[0]).toEqual(new Date(2026, 11, 12, 18));
    expect(reminderDates(18, new Date(2026, 11, 11, 17, 59, 30))[0]).toEqual(new Date(2026, 11, 12, 18));
  });

  it('never loops forever on an invalid hour', () => {
    expect(reminderDates(NaN, new Date(2026, 11, 11, 10))).toHaveLength(REMINDER_QUEUE_DAYS);
    expect(reminderDates(99, new Date(2026, 11, 11, 10))).toHaveLength(REMINDER_QUEUE_DAYS);
  });

  it('is always in the future, one per day, across month ends', () => {
    const now = new Date(2026, 11, 29, 21, 0);
    const dates = reminderDates(20, now);
    expect(dates.every((d) => d.getTime() > now.getTime())).toBe(true);
    expect(dates.map((d) => d.getDate())).toEqual([30, 31, 1, 2, 3, 4, 5]);
    expect(new Set(dates.map((d) => d.toDateString())).size).toBe(dates.length);
  });
});

describe('scheduleDailyReminder', () => {
  beforeAll(() => {
    (Platform as any).OS = 'ios';
  });

  it('schedules 7 date triggers that the real expo-notifications parser accepts as dates', async () => {
    await scheduleDailyReminder(18, 'tr');
    expect(mockScheduled).toHaveLength(REMINDER_QUEUE_DAYS);
    for (const req of mockScheduled) {
      expect(req.trigger.type).toBe('date');
      expect(req.trigger.date).toBeInstanceOf(Date);
      expect(req.content.sound).toBe('default');
      // Regression: without `type` the library treated the trigger as
      // "deliver immediately" (null on iOS, a channel trigger on Android).
      const parsed = parseTrigger(req.trigger);
      expect(parsed).toEqual({ type: 'date', timestamp: req.trigger.date.getTime(), channelId: 'daily-reminders' });
    }
  });

  it('sanity: the old trigger shape (no type) is NOT parsed as a date by the library', () => {
    const legacy = parseTrigger({ date: new Date(2030, 0, 1, 18), channelId: 'daily-reminders' });
    expect(legacy?.type).not.toBe('date');
  });

  it('localises the text and uses the word of that day', async () => {
    await scheduleDailyReminder(9, 'tr');
    const first = mockScheduled[0];
    const word = wordOfDay(first.trigger.date)!;
    expect(first.content.body).toContain(word.wordKu);
    expect(first.content.body).toContain(word.wordTr || word.wordEn);
  });

  it('overlapping calls never leave duplicates behind', async () => {
    await Promise.all([
      scheduleDailyReminder(8, 'en'),
      scheduleDailyReminder(21, 'en'),
      scheduleDailyReminder(18, 'tr'),
    ]);
    expect(mockScheduled).toHaveLength(REMINDER_QUEUE_DAYS);
    expect(mockScheduled.every((r) => r.trigger.date.getHours() === 18)).toBe(true);
  });

  it('turning reminders off right after on leaves nothing scheduled', async () => {
    const on = scheduleDailyReminder(18, 'en');
    const off = cancelDailyReminder();
    await Promise.all([on, off]);
    expect(mockScheduled).toHaveLength(0);
  });
});
