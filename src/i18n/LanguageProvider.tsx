import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales } from 'expo-localization';
import { Lang, LANGS, UiStrings } from './types';
import { STRINGS } from './strings';
import { useColors } from '../theme/ThemeProvider';
import BrandSplash from '../components/ui/BrandSplash';

const STORAGE_KEY = '@ferbun_lang';

/**
 * The bridge language for a phone's language list, which is in the owner's order
 * of preference: the first one the app speaks, else English. Walking the whole
 * list is what gives Turkish to someone who reads Kurdish first and Turkish second.
 */
export function bridgeLangFor(locales: { languageCode: string | null }[]): Lang {
  for (const { languageCode } of locales) {
    const match = LANGS.find((l) => l === languageCode);
    if (match) return match;
  }
  return 'en';
}

interface LanguageContextValue {
  /** Effective bridge language. Follows the phone until the user picks. */
  lang: Lang;
  /** True once the user has explicitly chosen a language (stored locally). */
  chosen: boolean;
  setLang: (l: Lang) => void;
  confirmLanguage: () => void;
  /** Sends a learner who is still in the intro back to the language picker. */
  reopenPicker: () => void;
  /** Active interface strings for the current language. */
  t: UiStrings;
  hydrated: boolean;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

/**
 * App-wide bridge-language provider. Resolves the interface language from a
 * locally persisted choice (no accounts), or from the phone's own language until
 * there is one, and exposes the matching string catalogue. Mirrors ThemeProvider
 * and must sit inside it (it reads the active palette for the hydrate-gate
 * splash). The taught variety is a separate choice.
 */
export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const colors = useColors();
  const [lang, setLangState] = useState<Lang>(() => bridgeLangFor(getLocales()));
  const [chosen, setChosen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);
        if (saved === 'en' || saved === 'tr') {
          setLangState(saved);
          setChosen(true);
        }
      } catch {}
      setHydrated(true);
    })();
  }, []);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    AsyncStorage.setItem(STORAGE_KEY, l).catch(() => {});
  }, []);

  // Persist the confirmed choice even when the learner kept the default
  // (never tapped another option), so the picker is not shown again.
  const confirmLanguage = useCallback(() => {
    setChosen(true);
    AsyncStorage.setItem(STORAGE_KEY, lang).catch(() => {});
  }, [lang]);

  // The saved choice stays put, so closing the app on the picker loses nothing.
  const reopenPicker = useCallback(() => setChosen(false), []);

  const t = STRINGS[lang];

  const value = useMemo<LanguageContextValue>(
    () => ({ lang, chosen, setLang, confirmLanguage, reopenPicker, t, hydrated }),
    [lang, chosen, setLang, confirmLanguage, reopenPicker, t, hydrated],
  );

  // Defer first paint until the saved language is read so a returning user never
  // sees a flash of the phone's language before their own choice loads. The
  // branded splash (on the already-resolved palette) bridges the brief gap.
  return (
    <LanguageContext.Provider value={value}>
      {hydrated ? children : <BrandSplash colors={colors} />}
    </LanguageContext.Provider>
  );
}

export function useLang(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLang must be used within a LanguageProvider');
  return ctx;
}

/** Active interface strings for the current bridge language. */
export function useT(): UiStrings {
  return useLang().t;
}
