import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { Appearance, useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { lightColors, darkColors } from './index';
import { ThemeContext, ThemeContextValue, ThemeMode, Scheme } from './themeContext';
import BrandSplash from '../components/ui/BrandSplash';

export type { ThemeMode, Scheme } from './themeContext';
export { useTheme, useColors } from './themeContext';

const STORAGE_KEY = '@ferbun_theme';

/**
 * App-wide appearance provider. Resolves the active colour scheme from a
 * persisted mode (system / light / dark) plus the OS scheme, and exposes the
 * matching colour palette. Components read colours through useColors() so they
 * follow the active scheme. Preference is stored locally (no accounts).
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const osScheme = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>('system');
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);
        if (saved === 'light' || saved === 'dark' || saved === 'system') {
          setModeState(saved);
        }
      } catch {}
      setHydrated(true);
    })();
  }, []);

  // What the system draws for the app (alerts, the share sheet, the keyboard) follows
  // the phone unless it is told about a pinned mode. null hands the choice back to the
  // phone. Missing on the web, where there is nothing of the kind to draw.
  useEffect(() => {
    if (hydrated) Appearance.setColorScheme?.(mode === 'system' ? null : mode);
  }, [hydrated, mode]);

  const setMode = useCallback((m: ThemeMode) => {
    setModeState(m);
    AsyncStorage.setItem(STORAGE_KEY, m).catch(() => {});
  }, []);

  const scheme: Scheme = mode === 'system' ? (osScheme === 'dark' ? 'dark' : 'light') : mode;
  const colors = scheme === 'dark' ? darkColors : lightColors;

  const value = useMemo<ThemeContextValue>(
    () => ({ colors, scheme, mode, setMode, hydrated }),
    [colors, scheme, mode, setMode, hydrated],
  );

  // Defer first paint until the saved mode is read so users who pinned light/dark
  // never see a one-frame flash of the opposite scheme on cold start. While the
  // flag loads we show the branded splash (on the resolved palette) rather than a
  // blank frame, bridging from the native splash to the app.
  return (
    <ThemeContext.Provider value={value}>
      {hydrated ? children : <BrandSplash colors={colors} />}
    </ThemeContext.Provider>
  );
}
