/** Reminders against the settings switch, the system permission and the language. */
let mockPermission: boolean | null = true;

jest.mock('../src/utils/notifications', () => ({
  hasNotificationPermission: jest.fn(async () => mockPermission),
  requestNotificationPermission: jest.fn(async () => mockPermission === true),
  scheduleDailyReminder: jest.fn(async () => {}),
  cancelDailyReminder: jest.fn(async () => {}),
}));

import { cancelDailyReminder, hasNotificationPermission, scheduleDailyReminder } from '../src/utils/notifications';
import { changeReminderHour, syncReminders, turnRemindersOff, turnRemindersOn } from '../src/stores/reminderSync';
import { useSettingsStore } from '../src/stores/settingsStore';

const settings = () => useSettingsStore.getState();

beforeEach(() => {
  mockPermission = true;
  jest.clearAllMocks();
  useSettingsStore.setState({ notificationsEnabled: false, remindersWanted: false, reminderHour: 18, hydrated: true });
});

describe('syncReminders', () => {
  it('leaves everything alone while reminders are off, or the settings are not loaded', async () => {
    await syncReminders('en');
    useSettingsStore.setState({ notificationsEnabled: true, hydrated: false });
    await syncReminders('en');
    expect(hasNotificationPermission).not.toHaveBeenCalled();
    expect(scheduleDailyReminder).not.toHaveBeenCalled();
  });

  it('arms the queue at the chosen hour, in the current language', async () => {
    useSettingsStore.setState({ notificationsEnabled: true, reminderHour: 8 });
    await syncReminders('en');
    await syncReminders('tr');
    expect(jest.mocked(scheduleDailyReminder).mock.calls).toEqual([[8, 'en'], [8, 'tr']]);
  });

  it('turns the switch off when the permission was taken away, and on again when it is back', async () => {
    useSettingsStore.setState({ notificationsEnabled: true });
    mockPermission = false;
    await syncReminders('en');
    expect(settings()).toMatchObject({ notificationsEnabled: false, remindersWanted: true });
    expect(cancelDailyReminder).toHaveBeenCalledTimes(1);

    await syncReminders('en'); // still not allowed
    expect(settings()).toMatchObject({ notificationsEnabled: false, remindersWanted: true });

    mockPermission = true;
    await syncReminders('en');
    expect(settings()).toMatchObject({ notificationsEnabled: true, remindersWanted: false });
    expect(scheduleDailyReminder).toHaveBeenCalledWith(18, 'en');
  });

  it('does not take an unreadable permission for a denial', async () => {
    useSettingsStore.setState({ notificationsEnabled: true });
    mockPermission = null;
    await syncReminders('en');
    expect(settings().notificationsEnabled).toBe(true);
    expect(cancelDailyReminder).not.toHaveBeenCalled();
  });

  it('respects a switch turned off while the system was being asked', async () => {
    useSettingsStore.setState({ notificationsEnabled: true });
    const sync = syncReminders('en');
    await turnRemindersOff();
    await sync;
    expect(settings().notificationsEnabled).toBe(false);
    expect(scheduleDailyReminder).not.toHaveBeenCalled();
  });
});

describe('the switch', () => {
  it('goes on with the permission', async () => {
    expect(await turnRemindersOn('tr')).toBe('on');
    expect(settings()).toMatchObject({ notificationsEnabled: true, remindersWanted: false });
    expect(scheduleDailyReminder).toHaveBeenCalledWith(18, 'tr');
  });

  it('tells that it was allowed before the queue is filled, and nothing when it was not', async () => {
    const onAllowed = jest.fn(() => expect(scheduleDailyReminder).not.toHaveBeenCalled());
    await turnRemindersOn('en', onAllowed);
    expect(scheduleDailyReminder).toHaveBeenCalledTimes(1);
    mockPermission = false;
    await turnRemindersOn('en', onAllowed);
    expect(onAllowed).toHaveBeenCalledTimes(1);
  });

  it('regression: allowing notifications in the system settings afterwards is enough', async () => {
    mockPermission = false;
    expect(await turnRemindersOn('tr')).toBe('denied');
    expect(settings()).toMatchObject({ notificationsEnabled: false, remindersWanted: true });
    mockPermission = true; // back from the system settings
    await syncReminders('tr');
    expect(settings().notificationsEnabled).toBe(true);
    expect(scheduleDailyReminder).toHaveBeenCalledWith(18, 'tr');
  });

  it('turned off means off, also for a wish that was waiting', async () => {
    mockPermission = false;
    await turnRemindersOn('en');
    await turnRemindersOff();
    mockPermission = true;
    await syncReminders('en');
    expect(settings()).toMatchObject({ notificationsEnabled: false, remindersWanted: false });
    expect(scheduleDailyReminder).not.toHaveBeenCalled();
  });

  it('a new hour re-arms the queue only while reminders are on', async () => {
    await changeReminderHour(8, 'en');
    expect(settings().reminderHour).toBe(8);
    expect(scheduleDailyReminder).not.toHaveBeenCalled();
    useSettingsStore.setState({ notificationsEnabled: true });
    await changeReminderHour(21, 'en');
    expect(scheduleDailyReminder).toHaveBeenCalledWith(21, 'en');
  });
});
