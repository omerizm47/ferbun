import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const ONBOARDING_KEY = '@ferbun_onboarded';

interface OnboardingState {
  /** null: not read from the device yet. true: a new learner, who sees the setup steps. */
  showOnboarding: boolean | null;
  hydrate: () => Promise<void>;
  /** Setup is finished; from now on the app opens on the loom. */
  complete: () => Promise<void>;
}

export const useOnboardingStore = create<OnboardingState>((set) => ({
  showOnboarding: null,

  hydrate: async () => {
    try {
      const val = await AsyncStorage.getItem(ONBOARDING_KEY);
      set({ showOnboarding: val !== 'true' });
    } catch {
      set({ showOnboarding: true });
    }
  },

  complete: async () => {
    try { await AsyncStorage.setItem(ONBOARDING_KEY, 'true'); } catch {}
    set({ showOnboarding: false });
  },
}));
