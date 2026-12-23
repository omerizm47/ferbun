/**
 * Daily reminders: the queue's fire times and texts, the trigger format the real
 * expo-notifications parser expects, serialisation of overlapping calls, and taps.
 */
const mockScheduled: any[] = [];
let mockTapListener: ((response: any) => void) | null = null;
let mockLastResponse: any = null;

jest.mock('expo-notifications/build/NotificationScheduler', () => ({ __esModule: true, default: {} }));
jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(async () => {}),
  getNotificationChannelAsync: jest.fn(async () => null),
  AndroidImportance: { NONE: 2, DEFAULT: 5 },
  IosAuthorizationStatus: { PROVISIONAL: 3 },
  SchedulableTriggerInputTypes: { DATE: 'date', CALENDAR: 'calendar' },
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
  dismissAllNotificationsAsync: jest.fn(async () => {}),
  addNotificationResponseReceivedListener: jest.fn((listener: any) => {
    mockTapListener = listener;
    return { remove: () => { mockTapListener = null; } };
  }),
  getLastNotificationResponse: jest.fn(() => mockLastResponse),
  clearLastNotificationResponse: jest.fn(() => { mockLastResponse = null; }),
}));

import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import {
  REMINDER_QUEUE_DAYS,
  cancelDailyReminder,
  clearDeliveredReminders,
  hasNotificationPermission,
  listenForReminderTaps,
  planReminders,
  reminderDates,
  requestNotificationPermission,
  scheduleDailyReminder,
  wordOfDay,
} from '../src/utils/notifications';
import { STRINGS } from '../src/i18n/strings';
import { useProgressStore } from '../src/stores/progressStore';
import { dayKey } from '../src/utils/dates';

const { parseTrigger } = jest.requireActual('expo-notifications/build/scheduleNotificationAsync');

beforeEach(async () => {
  await cancelDailyReminder();
  mockScheduled.length = 0;
  jest.clearAllMocks();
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
    expect(dates.slice(0, 5).map((d) => d.getDate())).toEqual([30, 31, 1, 2, 3]);
    expect(new Set(dates.map((d) => d.toDateString())).size).toBe(dates.length);
  });
});

describe('planReminders', () => {
  const now = new Date(2026, 11, 10, 12);
  const none = { streakRun: 0, lastActiveDate: null, forgivenDay: null, streakBefore: null, activeTrack: 'kmr' as const };
  const practised = (day: number, streakRun = 5) => ({ ...none, streakRun, lastActiveDate: dayKey(new Date(2026, 11, day)) });

  it('stays below the 64 notifications iOS keeps', () => {
    expect(planReminders(18, 'en', none, now)).toHaveLength(REMINDER_QUEUE_DAYS);
    expect(REMINDER_QUEUE_DAYS).toBeLessThan(64);
  });

  it('regression: says nothing today when today is already done', () => {
    const plan = planReminders(18, 'en', practised(10), now);
    expect(plan[0].date).toEqual(new Date(2026, 11, 11, 18));
    expect(plan).toHaveLength(REMINDER_QUEUE_DAYS - 1);
    expect(planReminders(18, 'en', practised(9), now)[0].date).toEqual(new Date(2026, 11, 10, 18));
  });

  it.each(['en', 'tr'] as const)('mentions the streak only while practice would still keep it (%s)', (lang) => {
    const { keepStreak, fewMinutes } = STRINGS[lang].reminders;
    const nudges = planReminders(18, lang, practised(10), now).map(({ body }) =>
      body.endsWith(keepStreak(5)) ? 'streak' : body.endsWith(fewMinutes) ? 'plain' : body);
    // The day after, and the day the forgiven day still saves it.
    expect(nudges.slice(0, 4)).toEqual(['streak', 'streak', 'plain', 'plain']);
    expect(new Set(nudges.slice(2))).toEqual(new Set(['plain']));
    expect(planReminders(18, lang, none, now)[0].body.endsWith(fewMinutes)).toBe(true);
  });

  it('names the word a tap should open', () => {
    const [first] = planReminders(18, 'en', none, now);
    const word = wordOfDay(first.date)!;
    expect(first.data).toEqual({ vocabId: word.id, trackId: 'kmr' });
    expect(first.body).toContain(word.wordKu);
  });
});

describe('scheduleDailyReminder', () => {
  beforeEach(() => {
    (Platform as any).OS = 'ios';
  });
  afterAll(() => {
    (Platform as any).OS = 'ios';
  });

  it('on iOS follows the clock on the wall, also in another time zone', async () => {
    await scheduleDailyReminder(18, 'tr');
    expect(mockScheduled).toHaveLength(REMINDER_QUEUE_DAYS);
    const dates = reminderDates(18);
    mockScheduled.forEach((req, i) => {
      expect(parseTrigger(req.trigger)).toEqual({
        type: 'calendar', repeats: false,
        year: dates[i].getFullYear(), month: dates[i].getMonth() + 1, day: dates[i].getDate(), hour: 18, minute: 0, second: 0,
      });
    });
  });

  it('on Android schedules date triggers that the real expo-notifications parser accepts as dates', async () => {
    (Platform as any).OS = 'android';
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
    const word = wordOfDay(reminderDates(9)[0])!;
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
    expect(mockScheduled.every((r) => r.trigger.hour === 18)).toBe(true);
  });

  it('names the Android channel in the language of the learner', async () => {
    (Platform as any).OS = 'android';
    await scheduleDailyReminder(18, 'tr');
    await scheduleDailyReminder(18, 'en');
    const names = jest.mocked(Notifications.setNotificationChannelAsync).mock.calls.map(([id, channel]) => [id, channel.name]);
    expect(names).toEqual([
      ['daily-reminders', STRINGS.tr.reminders.channelName],
      ['daily-reminders', STRINGS.en.reminders.channelName],
    ]);
  });

  it('sends nothing again while nothing changed, and does after practice', async () => {
    useProgressStore.setState({ streakRun: 0, lastActiveDate: null });
    await scheduleDailyReminder(18, 'en');
    await scheduleDailyReminder(18, 'en');
    expect(Notifications.cancelAllScheduledNotificationsAsync).toHaveBeenCalledTimes(1);
    useProgressStore.setState({ streakRun: 1, lastActiveDate: dayKey() });
    await scheduleDailyReminder(18, 'en');
    expect(Notifications.cancelAllScheduledNotificationsAsync).toHaveBeenCalledTimes(2);
    expect(mockScheduled[0].content.body).toContain(STRINGS.en.reminders.keepStreak(1));
    useProgressStore.setState({ streakRun: 0, lastActiveDate: null });
  });

  it('tries again after a queue that was only half sent', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    jest.mocked(Notifications.scheduleNotificationAsync).mockRejectedValueOnce(new Error('busy'));
    await scheduleDailyReminder(18, 'en');
    expect(mockScheduled).toHaveLength(0);
    await scheduleDailyReminder(18, 'en');
    expect(mockScheduled).toHaveLength(REMINDER_QUEUE_DAYS);
    warn.mockRestore();
  });

  it('turning reminders off right after on leaves nothing scheduled', async () => {
    const on = scheduleDailyReminder(18, 'en');
    const off = cancelDailyReminder();
    await Promise.all([on, off]);
    expect(mockScheduled).toHaveLength(0);
  });
});

describe('the permission', () => {
  const channel = (importance: number | null) =>
    jest.mocked(Notifications.getNotificationChannelAsync).mockResolvedValueOnce(importance === null ? null : ({ importance } as any));
  const both = async (importance: number | null) => {
    channel(importance);
    const has = await hasNotificationPermission();
    channel(importance);
    return [has, await requestNotificationPermission()];
  };

  beforeEach(() => {
    (Platform as any).OS = 'android';
  });
  afterAll(() => {
    (Platform as any).OS = 'ios';
  });

  it('counts as missing when the reminder category alone is switched off on Android', async () => {
    expect(await both(Notifications.AndroidImportance.NONE)).toEqual([false, false]);
    expect(Notifications.getNotificationChannelAsync).toHaveBeenCalledWith('daily-reminders');
  });

  it('is there with a category that is on, or that does not exist yet', async () => {
    expect(await both(Notifications.AndroidImportance.DEFAULT)).toEqual([true, true]);
    expect(await both(null)).toEqual([true, true]);
  });

  it('checks the category also right after the learner allowed notifications', async () => {
    jest.mocked(Notifications.getPermissionsAsync).mockResolvedValueOnce({ granted: false, canAskAgain: true } as any);
    channel(Notifications.AndroidImportance.NONE);
    expect(await requestNotificationPermission()).toBe(false);
    expect(Notifications.requestPermissionsAsync).toHaveBeenCalledTimes(1);
  });

  it('does not take a category that cannot be read for a blocked one', async () => {
    jest.mocked(Notifications.getNotificationChannelAsync).mockRejectedValueOnce(new Error('busy'));
    expect(await hasNotificationPermission()).toBe(true);
  });

  it('asks nothing about categories on iOS', async () => {
    (Platform as any).OS = 'ios';
    expect(await hasNotificationPermission()).toBe(true);
    expect(await requestNotificationPermission()).toBe(true);
    expect(Notifications.getNotificationChannelAsync).not.toHaveBeenCalled();
  });
});

describe('delivered reminders', () => {
  const tap = (identifier: string, data: object | undefined) => ({ notification: { request: { identifier, content: { data } } } });
  const word = { vocabId: 'v001', trackId: 'kmr' };

  it('are taken off the lock screen, and a failure is not the caller\'s problem', async () => {
    await clearDeliveredReminders();
    expect(Notifications.dismissAllNotificationsAsync).toHaveBeenCalledTimes(1);
    jest.mocked(Notifications.dismissAllNotificationsAsync).mockRejectedValueOnce(new Error('unsupported'));
    await expect(clearDeliveredReminders()).resolves.toBeUndefined();
  });

  it('report their word when tapped, once per tap, until the listener goes', () => {
    const onTap = jest.fn();
    const stop = listenForReminderTaps(onTap);
    mockTapListener!(tap('a', word));
    mockTapListener!(tap('a', word));
    mockTapListener!(tap('b', { vocabId: 'v002', trackId: 'ckb' }));
    expect(onTap.mock.calls).toEqual([[word], [{ vocabId: 'v002', trackId: 'ckb' }]]);
    stop();
    expect(mockTapListener).toBeNull();
  });

  it('report the tap that launched the app, but not again after a reload', () => {
    mockLastResponse = tap('launch', word);
    const onTap = jest.fn();
    listenForReminderTaps(onTap)();
    expect(onTap).toHaveBeenCalledWith(word);
    listenForReminderTaps(onTap)();
    expect(onTap).toHaveBeenCalledTimes(1);
  });

  it('from an older version of the app carry no word and are ignored', () => {
    const onTap = jest.fn();
    listenForReminderTaps(onTap);
    [undefined, {}, { vocabId: 'v001' }, { vocabId: 'v001', trackId: 'xx' }, { vocabId: 1, trackId: 'kmr' }]
      .forEach((data, i) => mockTapListener!(tap(`old-${i}`, data)));
    expect(onTap).not.toHaveBeenCalled();
  });
});
