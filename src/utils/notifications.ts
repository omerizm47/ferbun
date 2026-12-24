import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { getActiveTrackContent } from '../hooks/useTrackContent';
import type { VocabWord } from '../data/types';
import { DYE } from '../theme';
import { Lang } from '../i18n/types';
import { STRINGS } from '../i18n/strings';

/**
 * Daily "word of the day" reminder (local notifications only: nothing leaves
 * the device). Every call is best-effort and never throws into UI handlers; on
 * Expo Go or the web build it simply no-ops. The code is identical on iOS and
 * Android, with the Android-only notification channel guarded by Platform.
 */

const CHANNEL_ID = 'daily-reminders';
/** How many upcoming daily reminders are queued (re-armed on every launch). */
export const REMINDER_QUEUE_DAYS = 7;

// Foreground presentation (iOS 14+ uses banner/list, not the deprecated alert).
try {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
} catch {
  /* no-op (unsupported environment) */
}

/** Android requires an explicit channel; iOS ignores this entirely. */
export async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  try {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Daily reminders',
      importance: Notifications.AndroidImportance.DEFAULT,
      lightColor: DYE.fire,
    });
  } catch {
    /* no-op */
  }
}

const isGranted = (p: Notifications.NotificationPermissionsStatus) =>
  p.granted || p.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;

/**
 * Current permission, without prompting: true / false, or null when it could
 * not be read (so callers never treat a transient error as a denial).
 */
export async function hasNotificationPermission(): Promise<boolean | null> {
  try {
    return isGranted(await Notifications.getPermissionsAsync());
  } catch {
    return null;
  }
}

/**
 * Ask for permission. iOS will not re-prompt once denied, so callers should
 * offer an "open Settings" path when this resolves false. Returns true when
 * notifications may be shown (granted or provisional).
 */
export async function requestNotificationPermission(): Promise<boolean> {
  try {
    const current = await Notifications.getPermissionsAsync();
    if (isGranted(current)) return true;
    if (current.canAskAgain === false) return false;

    const requested = await Notifications.requestPermissionsAsync({
      ios: { allowAlert: true, allowBadge: true, allowSound: true },
    });
    return isGranted(requested);
  } catch {
    return false;
  }
}

/**
 * The fire times for the reminder queue: `hour`:00 local time on each of the
 * next days, starting today when that time is still ahead (with a minute of
 * margin), so turning reminders on in the morning still reminds this evening.
 */
export function reminderDates(hour: number, now: Date = new Date(), count = REMINDER_QUEUE_DAYS): Date[] {
  const safeHour = Number.isInteger(hour) && hour >= 0 && hour <= 23 ? hour : 18;
  const dates: Date[] = [];
  // At most one day is skipped (today, when its time has passed).
  for (let dayOffset = 0; dates.length < count && dayOffset <= count; dayOffset++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + dayOffset, safeHour, 0, 0, 0);
    if (d.getTime() > now.getTime() + 60_000) dates.push(d);
  }
  return dates;
}

/** Stable "word of the day" for a calendar day (same word for everyone that day); undefined for a track with no words. */
export function wordOfDay(date: Date, words: VocabWord[] = getActiveTrackContent().vocabulary): VocabWord | undefined {
  if (words.length === 0) return undefined;
  const startOfYear = new Date(date.getFullYear(), 0, 0);
  const dayOfYear = Math.round(
    (new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime() - startOfYear.getTime()) / 86_400_000,
  );
  return words[((dayOfYear % words.length) + words.length) % words.length];
}

// Scheduling is cancel-then-add, so two overlapping calls (quick hour taps, a
// language switch during launch) would interleave and leave duplicates behind.
// Every operation runs strictly after the previous one finished.
let queue: Promise<void> = Promise.resolve();
function serialize(task: () => Promise<void>): Promise<void> {
  const run = queue.then(task, task);
  queue = run.catch(() => {});
  return run;
}

async function scheduleNow(hour: number, lang: Lang): Promise<void> {
  try {
    await ensureAndroidChannel();
    await Notifications.cancelAllScheduledNotificationsAsync();

    const t = STRINGS[lang];
    const { vocabulary } = getActiveTrackContent();
    for (const date of reminderDates(hour)) {
      // A track with no words has no word of the day: the queue stays cleared.
      const word = wordOfDay(date, vocabulary);
      if (!word) return;
      const meaning = lang === 'tr' ? (word.wordTr || word.wordEn) : word.wordEn;
      await Notifications.scheduleNotificationAsync({
        content: {
          title: t.notifications.wordOfDayTitle,
          body: t.notifications.wordOfDayBody(word.wordKu, meaning),
          sound: 'default',
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date,
          channelId: CHANNEL_ID,
        },
      });
    }
  } catch (e) {
    console.warn('[Fêrbûn Notifications] Failed to schedule daily reminders:', e);
  }
}

/**
 * Re-arm the rolling queue of daily reminders (each with a different "Word of
 * the Day"), replacing any previously scheduled ones. If the app is not opened
 * for a week the queue simply runs out, with no endless ghost reminders.
 */
export function scheduleDailyReminder(hour: number, lang: Lang): Promise<void> {
  return serialize(() => scheduleNow(hour, lang));
}

/** Remove all scheduled reminders (e.g. when the user turns reminders off). */
export function cancelDailyReminder(): Promise<void> {
  return serialize(async () => {
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
    } catch {
      /* no-op */
    }
  });
}
