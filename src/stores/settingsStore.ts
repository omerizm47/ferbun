import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_DAILY_GOAL_XP, DEFAULT_REMINDER_HOUR } from '../theme';
import { readStored } from './storage';

const STORAGE_KEY = '@ferbun_settings';

/**
 * Device-local preferences for the daily goal + reminder. Kept separate from
 * progress so toggling a reminder never rewrites the (larger) progress blob.
 * No accounts — everything stays on the device.
 */
interface SettingsState {
  notificationsEnabled: boolean;
  /**
   * The learner switched reminders on, but the system does not allow them. They
   * come on by themselves once it does (see reminderSync.ts).
   */
  remindersWanted: boolean;
  /** Local hour (0–23) the daily reminder fires. */
  reminderHour: number;
  /** Target XP per day for the goal ring. */
  dailyGoalXp: number;
  soundEffectsEnabled: boolean;
  hapticsEnabled: boolean;
  cardDirection: 'ku_to_tr_en' | 'tr_en_to_ku';
  /** The learner has been asked once for a daily goal and a reminder, so nothing asks again. */
  planOffered: boolean;
  /** False until the stored settings were read; until then nothing is saved over them. */
  hydrated: boolean;

  /** Switch reminders on or off. Either way nothing is left waiting for a permission. */
  setNotificationsEnabled: (enabled: boolean) => void;
  /** Switch reminders off, but remember that they were wanted. */
  holdReminders: () => void;
  setReminderHour: (hour: number) => void;
  setDailyGoalXp: (xp: number) => void;
  setSoundEffectsEnabled: (enabled: boolean) => void;
  setHapticsEnabled: (enabled: boolean) => void;
  setCardDirection: (dir: 'ku_to_tr_en' | 'tr_en_to_ku') => void;
  setPlanOffered: () => void;
  loadFromStorage: () => Promise<void>;
}

const isHour = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 23;
const isGoal = (v: unknown): v is number => Number.isFinite(v) && (v as number) > 0;

export const useSettingsStore = create<SettingsState>((set, get) => ({
  notificationsEnabled: false,
  remindersWanted: false,
  reminderHour: DEFAULT_REMINDER_HOUR,
  dailyGoalXp: DEFAULT_DAILY_GOAL_XP,
  soundEffectsEnabled: true,
  hapticsEnabled: true,
  cardDirection: 'ku_to_tr_en',
  planOffered: false,
  hydrated: false,

  setNotificationsEnabled: (enabled) => {
    set({ notificationsEnabled: enabled, remindersWanted: false });
    persist(get());
  },
  holdReminders: () => {
    set({ notificationsEnabled: false, remindersWanted: true });
    persist(get());
  },
  setReminderHour: (hour) => {
    set({ reminderHour: hour });
    persist(get());
  },
  setDailyGoalXp: (xp) => {
    set({ dailyGoalXp: xp });
    persist(get());
  },
  setSoundEffectsEnabled: (enabled) => {
    set({ soundEffectsEnabled: enabled });
    persist(get());
  },
  setHapticsEnabled: (enabled) => {
    set({ hapticsEnabled: enabled });
    persist(get());
  },
  setCardDirection: (dir) => {
    set({ cardDirection: dir });
    persist(get());
  },
  setPlanOffered: () => {
    set({ planOffered: true });
    persist(get());
  },

  loadFromStorage: async () => {
    let raw: string | null;
    try {
      raw = await readStored(STORAGE_KEY);
    } catch (e) {
      console.error('Failed to load settings:', e);
      return;
    }
    try {
      if (raw) {
        const parsed = JSON.parse(raw);
        set({
          notificationsEnabled: !!parsed.notificationsEnabled,
          remindersWanted: !!parsed.remindersWanted,
          reminderHour: isHour(parsed.reminderHour) ? parsed.reminderHour : DEFAULT_REMINDER_HOUR,
          dailyGoalXp: isGoal(parsed.dailyGoalXp) ? parsed.dailyGoalXp : DEFAULT_DAILY_GOAL_XP,
          soundEffectsEnabled: parsed.soundEffectsEnabled !== false,
          hapticsEnabled: parsed.hapticsEnabled !== false,
          cardDirection: parsed.cardDirection === 'tr_en_to_ku' ? 'tr_en_to_ku' : 'ku_to_tr_en',
          planOffered: !!parsed.planOffered,
        });
      }
    } catch (e) {
      // Damaged text holds nothing worth keeping: the defaults stand and the next change replaces it.
      console.error('Failed to read settings:', e);
    }
    set({ hydrated: true });
  },
}));

function persist(s: SettingsState) {
  if (!s.hydrated) return;
  AsyncStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      notificationsEnabled: s.notificationsEnabled,
      remindersWanted: s.remindersWanted,
      reminderHour: s.reminderHour,
      dailyGoalXp: s.dailyGoalXp,
      soundEffectsEnabled: s.soundEffectsEnabled,
      hapticsEnabled: s.hapticsEnabled,
      cardDirection: s.cardDirection,
      planOffered: s.planOffered,
    }),
  ).catch(() => {});
}
