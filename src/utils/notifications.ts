import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { getActiveTrackContent } from '../hooks/useTrackContent';
import type { VocabWord } from '../data/types';
import { DYE } from '../theme';
import { TrackId, getTrack, isTrackId } from '../data/tracks';
import { Lang } from '../i18n/types';
import { STRINGS } from '../i18n/strings';
import { StreakSource, selectStreakStatus, useProgressStore } from '../stores/progressStore';

/**
 * Daily "word of the day" reminder (local notifications only: nothing leaves
 * the device). Every call is best-effort and never throws into UI handlers; on
 * Expo Go or the web build it simply no-ops. The code is identical on iOS and
 * Android, with the Android-only notification channel guarded by Platform.
 */

const CHANNEL_ID = 'daily-reminders';
/**
 * How many upcoming daily reminders are queued (re-armed on every launch). A
 * learner who stays away gets two months of them. iOS keeps at most 64 pending
 * notifications per app and silently drops the rest.
 */
export const REMINDER_QUEUE_DAYS = 60;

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

/**
 * Android requires an explicit channel; iOS ignores this entirely. Its name is
 * shown in the system settings, and calling again with the same id renames it.
 */
export async function ensureAndroidChannel(lang: Lang): Promise<void> {
  if (Platform.OS !== 'android') return;
  try {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: STRINGS[lang].reminders.channelName,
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
 * On Android the learner can switch off the reminder category alone. The
 * permission of the app then still reads as granted, and an app cannot switch
 * its category on again, so for a reminder this is the same as no permission.
 */
async function isChannelBlocked(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  try {
    // null until the first reminder is scheduled, which creates the channel.
    const channel = await Notifications.getNotificationChannelAsync(CHANNEL_ID);
    return channel?.importance === Notifications.AndroidImportance.NONE;
  } catch {
    return false;
  }
}

/**
 * Whether reminders may be shown, without prompting: true / false, or null when
 * it could not be read (so callers never treat a transient error as a denial).
 */
export async function hasNotificationPermission(): Promise<boolean | null> {
  try {
    return isGranted(await Notifications.getPermissionsAsync()) && !(await isChannelBlocked());
  } catch {
    return null;
  }
}

/**
 * Ask for permission. iOS will not re-prompt once denied, and Android never
 * prompts for a switched-off category, so callers should offer an "open
 * Settings" path when this resolves false. Returns true when notifications may
 * be shown (granted or provisional).
 */
export async function requestNotificationPermission(): Promise<boolean> {
  try {
    const current = await Notifications.getPermissionsAsync();
    if (isGranted(current)) return !(await isChannelBlocked());
    if (current.canAskAgain === false) return false;

    const requested = await Notifications.requestPermissionsAsync({
      ios: { allowAlert: true, allowBadge: true, allowSound: true },
    });
    return isGranted(requested) && !(await isChannelBlocked());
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

/** The word a reminder is about. Travels with the notification, so a tap can open it. */
export interface ReminderWord {
  vocabId: string;
  trackId: TrackId;
}

export interface PlannedReminder {
  date: Date;
  title: string;
  body: string;
  data: ReminderWord;
}

/**
 * The reminders to queue at `now`, worked out from what is known now: none for a
 * day already practised, and the streak is only mentioned on days on which
 * practising would still keep it. A track with no words has no word of the day,
 * so nothing is planned for it.
 */
export function planReminders(
  hour: number,
  lang: Lang,
  progress: StreakSource & { activeTrack: TrackId },
  now: Date = new Date(),
): PlannedReminder[] {
  const t = STRINGS[lang].reminders;
  const { vocabulary } = getTrack(progress.activeTrack).content;
  const plan: PlannedReminder[] = [];
  for (const date of reminderDates(hour, now)) {
    const word = wordOfDay(date, vocabulary);
    const streak = selectStreakStatus(progress, date.getTime());
    if (!word || streak.kind === 'done') continue;
    const meaning = lang === 'tr' ? word.wordTr || word.wordEn : word.wordEn;
    const nudge = streak.count > 0 ? t.keepStreak(streak.count) : t.fewMinutes;
    plan.push({
      date,
      title: t.wordOfDayTitle,
      body: `${t.wordOfDayBody(word.wordKu, meaning)} ${nudge}`,
      data: { vocabId: word.id, trackId: progress.activeTrack },
    });
  }
  return plan;
}

/**
 * On iOS a calendar trigger is matched against the clock on the wall, so 18:00
 * stays 18:00 after a flight. Android has no such trigger: there the reminder
 * keeps its instant until the next launch arms the queue again.
 */
function triggerFor(date: Date): Notifications.SchedulableNotificationTriggerInput {
  if (Platform.OS === 'ios') {
    return {
      type: Notifications.SchedulableTriggerInputTypes.CALENDAR,
      repeats: false,
      year: date.getFullYear(),
      month: date.getMonth() + 1,
      day: date.getDate(),
      hour: date.getHours(),
      minute: date.getMinutes(),
      second: 0,
    };
  }
  return { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: CHANNEL_ID };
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

/** The plan the system holds, as text. Returning to the app usually changes nothing, and then nothing is sent. */
let armed: string | null = null;

async function scheduleNow(hour: number, lang: Lang): Promise<void> {
  try {
    const plan = planReminders(hour, lang, useProgressStore.getState());
    const wanted = JSON.stringify([lang, plan]);
    if (wanted === armed) return;
    armed = null;
    await ensureAndroidChannel(lang);
    await Notifications.cancelAllScheduledNotificationsAsync();
    for (const { date, title, body, data } of plan) {
      await Notifications.scheduleNotificationAsync({
        content: { title, body, data: { ...data }, sound: 'default' },
        trigger: triggerFor(date),
      });
    }
    armed = wanted;
  } catch (e) {
    console.warn('[Fêrbûn Notifications] Failed to schedule daily reminders:', e);
  }
}

/**
 * Re-arm the rolling queue of daily reminders (each with a different "Word of
 * the Day"), replacing any previously scheduled ones. Call it again whenever
 * practice, language or track changes what they should say. If the app is not
 * opened for two months the queue simply runs out, with no endless ghost reminders.
 */
export function scheduleDailyReminder(hour: number, lang: Lang): Promise<void> {
  return serialize(() => scheduleNow(hour, lang));
}

/** Remove all scheduled reminders (e.g. when the user turns reminders off). */
export function cancelDailyReminder(): Promise<void> {
  return serialize(async () => {
    armed = null;
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
    } catch {
      /* no-op */
    }
  });
}

/** Take delivered reminders off the lock screen: once the app is open, yesterday's "today's word" is only clutter. */
export async function clearDeliveredReminders(): Promise<void> {
  try {
    await Notifications.dismissAllNotificationsAsync();
  } catch {
    /* no-op */
  }
}

function reminderWordOf(response: Notifications.NotificationResponse): ReminderWord | null {
  const data = response.notification.request.content.data;
  const { vocabId, trackId } = data ?? {};
  return typeof vocabId === 'string' && typeof trackId === 'string' && isTrackId(trackId) ? { vocabId, trackId } : null;
}

/**
 * Report the word of a tapped reminder, including the tap that launched the app.
 * Returns the function that stops listening. Reminders queued by an older
 * version carry no word and are not reported.
 */
export function listenForReminderTaps(onTap: (word: ReminderWord) => void): () => void {
  let handled: string | null = null;
  const handle = (response: Notifications.NotificationResponse | null) => {
    if (!response) return;
    // The tap that launched the app can arrive both ways.
    const id = response.notification.request.identifier;
    if (id === handled) return;
    handled = id;
    try {
      // Otherwise the same tap would be reported again after a reload.
      Notifications.clearLastNotificationResponse();
    } catch {
      /* no-op */
    }
    const word = reminderWordOf(response);
    if (word) onTap(word);
  };
  try {
    const sub = Notifications.addNotificationResponseReceivedListener(handle);
    handle(Notifications.getLastNotificationResponse());
    return () => sub.remove();
  } catch {
    return () => {};
  }
}
