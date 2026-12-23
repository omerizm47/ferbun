/** Settings and first-run flags: what is loaded, what is refused, and what a failed read must not do. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ONBOARDING_KEY, useOnboardingStore } from '../src/stores/onboardingStore';
import { useSettingsStore } from '../src/stores/settingsStore';
import { DAILY_GOAL_OPTIONS, DEFAULT_DAILY_GOAL_XP, DEFAULT_REMINDER_HOUR } from '../src/theme';

const KEY = '@ferbun_settings';
const settings = () => useSettingsStore.getState();
const onboarding = () => useOnboardingStore.getState();

/** Runs a load whose retries wait on timers. */
const settle = async (work: Promise<void>) => {
  await jest.advanceTimersByTimeAsync(2000);
  await work;
};
const failReads = (times: number) => {
  for (let i = 0; i < times; i++) jest.mocked(AsyncStorage.getItem).mockRejectedValueOnce(new Error('disk'));
};

beforeEach(async () => {
  jest.useFakeTimers();
  await AsyncStorage.clear();
  useSettingsStore.setState(useSettingsStore.getInitialState());
  useOnboardingStore.setState(useOnboardingStore.getInitialState());
  jest.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

describe('settings', () => {
  it('come back as they were left', async () => {
    await settle(settings().loadFromStorage());
    settings().setDailyGoalXp(20);
    settings().setReminderHour(8);
    settings().setCardDirection('tr_en_to_ku');
    settings().setSoundEffectsEnabled(false);
    settings().setPlanOffered();
    settings().holdReminders();
    useSettingsStore.setState(useSettingsStore.getInitialState());
    await settle(settings().loadFromStorage());
    expect(settings()).toMatchObject({
      dailyGoalXp: 20, reminderHour: 8, cardDirection: 'tr_en_to_ku', soundEffectsEnabled: false, hapticsEnabled: true,
      planOffered: true, notificationsEnabled: false, remindersWanted: true, hydrated: true,
    });
  });

  it('keep a goal saved by an older version, and offer a gentler one than 50', async () => {
    await AsyncStorage.setItem(KEY, JSON.stringify({ notificationsEnabled: true, reminderHour: 21, dailyGoalXp: 150 }));
    await settle(settings().loadFromStorage());
    expect(settings()).toMatchObject({ notificationsEnabled: true, reminderHour: 21, dailyGoalXp: 150, planOffered: false });
    expect(DAILY_GOAL_OPTIONS).toEqual(expect.arrayContaining([50, 100, 150, 200]));
    expect(Math.min(...DAILY_GOAL_OPTIONS)).toBeLessThan(50);
    expect(DAILY_GOAL_OPTIONS).toContain(DEFAULT_DAILY_GOAL_XP);
  });

  it.each([['-1', '0'], ['24', '-50'], ['7.5', 'null'], ['"8"', '"50"']])('replace an impossible hour %s and goal %s', async (hour, goal) => {
    await AsyncStorage.setItem(KEY, `{"reminderHour":${hour},"dailyGoalXp":${goal}}`);
    await settle(settings().loadFromStorage());
    expect(settings()).toMatchObject({ reminderHour: DEFAULT_REMINDER_HOUR, dailyGoalXp: DEFAULT_DAILY_GOAL_XP });
  });

  it('start from the defaults when the stored text is damaged', async () => {
    await AsyncStorage.setItem(KEY, '{"dailyGoalXp":15');
    await settle(settings().loadFromStorage());
    expect(settings()).toMatchObject({ hydrated: true, dailyGoalXp: DEFAULT_DAILY_GOAL_XP });
  });

  it('that could not be read are not saved over', async () => {
    const saved = JSON.stringify({ dailyGoalXp: 200 });
    await AsyncStorage.setItem(KEY, saved);
    failReads(3);
    await settle(settings().loadFromStorage());
    expect(settings().hydrated).toBe(false);
    settings().setHapticsEnabled(false);
    expect(await AsyncStorage.getItem(KEY)).toBe(saved);
    await settle(settings().loadFromStorage());
    expect(settings()).toMatchObject({ hydrated: true, dailyGoalXp: 200 });
  });
});

describe('first run', () => {
  it('shows the intro to a new learner only', async () => {
    await settle(onboarding().hydrate());
    expect(onboarding().showOnboarding).toBe(true);
    await onboarding().complete();
    await settle(onboarding().hydrate());
    expect(onboarding().showOnboarding).toBe(false);
    await onboarding().replayIntro();
    expect(onboarding().showOnboarding).toBe(true);
  });

  it('regression: a failed read does not show the intro to a returning learner', async () => {
    await AsyncStorage.setItem(ONBOARDING_KEY, 'true');
    failReads(3);
    await settle(onboarding().hydrate());
    expect(onboarding()).toMatchObject({ showOnboarding: null, loadError: true });
    await settle(onboarding().hydrate());
    expect(onboarding()).toMatchObject({ showOnboarding: false, loadError: false });
  });

  it('a read that fails for a moment is tried again', async () => {
    await AsyncStorage.setItem(ONBOARDING_KEY, 'true');
    failReads(2);
    await settle(onboarding().hydrate());
    expect(onboarding()).toMatchObject({ showOnboarding: false, loadError: false });
  });
});
