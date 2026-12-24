import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { readStored } from './storage';

export const ONBOARDING_KEY = '@ferbun_onboarded';

interface OnboardingState {
  /** null: not read from the device yet. true: a new learner, who sees the setup steps. */
  showOnboarding: boolean | null;
  /** The flag could not be read, so nobody knows yet whether this is a new learner. hydrate tries again. */
  loadError: boolean;
  hydrate: () => Promise<void>;
  /** Setup is finished; from now on the app opens on the loom. */
  complete: () => Promise<void>;
}

export const useOnboardingStore = create<OnboardingState>((set) => ({
  showOnboarding: null,
  loadError: false,

  hydrate: async () => {
    set({ loadError: false });
    try {
      const val = await readStored(ONBOARDING_KEY);
      set({ showOnboarding: val !== 'true' });
    } catch {
      // Showing the intro would tell a returning learner that they are new here.
      set({ loadError: true });
    }
  },

  complete: async () => {
    try { await AsyncStorage.setItem(ONBOARDING_KEY, 'true'); } catch {}
    set({ showOnboarding: false });
  },
}));
