// Fêrbûn: keeps the queued reminders in step with the switch in the settings, the
// system permission, the language and the learner's progress. Functions rather
// than a hook, so the app shell, Profile and the first-lesson offer share them.

import { Platform } from 'react-native';
import { Lang } from '../i18n/types';
import {
  cancelDailyReminder,
  hasNotificationPermission,
  requestNotificationPermission,
  scheduleDailyReminder,
} from '../utils/notifications';
import { useSettingsStore } from './settingsStore';

/**
 * Bring the queue up to date. Call on launch, on return to the foreground, and
 * when the language, the track or the day of the last practice changes. When the
 * permission was taken away in the system settings, the switch goes off instead
 * of pretending; when it is given back, reminders the learner wanted come on.
 */
export async function syncReminders(lang: Lang): Promise<void> {
  const wanted = () => {
    const s = useSettingsStore.getState();
    return s.hydrated && (s.notificationsEnabled || s.remindersWanted);
  };
  if (Platform.OS === 'web' || !wanted()) return;
  const permission = await hasNotificationPermission();
  if (permission === null) return; // unknown right now, so keep the user's setting
  if (!wanted()) return; // switched off while the system was being asked

  const { notificationsEnabled, reminderHour, holdReminders, setNotificationsEnabled } = useSettingsStore.getState();
  if (!permission) {
    if (!notificationsEnabled) return;
    holdReminders();
    await cancelDailyReminder();
    return;
  }
  if (!notificationsEnabled) setNotificationsEnabled(true);
  await scheduleDailyReminder(reminderHour, lang);
}

/**
 * Switch reminders on, asking for the permission if needed. On 'denied' the
 * caller offers the way to the system settings; the wish is remembered, and
 * syncReminders fulfils it when the learner comes back with the permission given.
 * `onAllowed` runs before the reminders are queued: two months of them take a
 * moment, and no page has to wait for that.
 */
export async function turnRemindersOn(lang: Lang, onAllowed?: () => void): Promise<'on' | 'denied'> {
  const { holdReminders, setNotificationsEnabled } = useSettingsStore.getState();
  if (!(await requestNotificationPermission())) {
    holdReminders();
    return 'denied';
  }
  setNotificationsEnabled(true);
  onAllowed?.();
  await scheduleDailyReminder(useSettingsStore.getState().reminderHour, lang);
  return 'on';
}

export async function turnRemindersOff(): Promise<void> {
  useSettingsStore.getState().setNotificationsEnabled(false);
  await cancelDailyReminder();
}

export async function changeReminderHour(hour: number, lang: Lang): Promise<void> {
  const { setReminderHour, notificationsEnabled } = useSettingsStore.getState();
  setReminderHour(hour);
  if (notificationsEnabled) await scheduleDailyReminder(hour, lang);
}
