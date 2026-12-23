import React from 'react';
import { useTheme } from '../../theme/ThemeProvider';
import { useLang } from '../../i18n/LanguageProvider';
import { spokenPair } from '../../data/chrome';
import { useChrome } from '../../hooks/useChrome';
import { useSettingsStore } from '../../stores/settingsStore';
import { Card, Field, Options, Section, SwitchRow } from './controls';

/** How the app itself looks, sounds and speaks. */
export default function AppSettings() {
  const { mode, setMode } = useTheme();
  const { t, lang, setLang } = useLang();
  const chrome = useChrome();
  const { soundEffectsEnabled, setSoundEffectsEnabled, hapticsEnabled, setHapticsEnabled } = useSettingsStore();

  const appearances = [
    { value: 'system', icon: 'phone-portrait-outline', taught: chrome.appSystem, label: t.profile.appSystem },
    { value: 'light', icon: 'sunny-outline', taught: chrome.appLight, label: t.profile.appLight },
    { value: 'dark', icon: 'moon-outline', taught: chrome.appDark, label: t.profile.appDark },
  ] as const;

  return (
    <Section title={t.profile.appSettings}>
      <Card>
        {/* The bridge language: how Kurdish is taught. Each one is named in itself. */}
        <Field label={t.language.settingTitle}>
          <Options
            value={lang}
            onChange={setLang}
            options={[
              { value: 'en', label: t.language.englishName, accessibilityLabel: t.language.englishName },
              { value: 'tr', label: t.language.turkishName, accessibilityLabel: t.language.turkishName },
            ]}
          />
        </Field>
        <Field label={t.profile.appearance}>
          <Options
            value={mode}
            onChange={setMode}
            options={appearances.map((a) => ({ ...a, accessibilityLabel: spokenPair(a.taught, t.profile.appearanceA11y(a.label)) }))}
          />
        </Field>
        <SwitchRow title={t.profile.prefSoundEffects} value={soundEffectsEnabled} onChange={setSoundEffectsEnabled} />
        <SwitchRow title={t.profile.prefHaptics} value={hapticsEnabled} onChange={setHapticsEnabled} />
      </Card>
    </Section>
  );
}
