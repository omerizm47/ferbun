import React, { useState } from 'react';
import { Linking, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DAILY_GOAL_OPTIONS, GUTTER, MAX_WIDTH, REMINDER_TIME_OPTIONS, XP_PER_LESSON } from '../theme';
import { ThemeMode, useTheme } from '../theme/themeContext';
import { useLang } from '../i18n/LanguageProvider';
import type { Lang } from '../i18n/types';
import { TrackId, getTrack } from '../data/tracks';
import { useChrome } from '../hooks/useChrome';
import { RootStackParamList } from '../navigation/AppNavigator';
import { TRACK_IDS } from '../stores/progressMigration';
import { useProgressStore } from '../stores/progressStore';
import { useSettingsStore } from '../stores/settingsStore';
import { haptics } from '../utils/haptics';
import { cancelDailyReminder, requestNotificationPermission, scheduleDailyReminder } from '../utils/notifications';
import AskSheet from '../components/ui/AskSheet';
import Btn from '../components/ui/Btn';
import Choice from '../components/ui/Choice';
import Icon from '../components/ui/Icon';
import { sentence } from '../components/ui/Ku';
import { Lozenge } from '../components/ui/Lozenges';
import Press from '../components/ui/Press';
import SystemBar from '../components/ui/SystemBar';
import Toggle from '../components/ui/Toggle';
import TopBar from '../components/ui/TopBar';
import Txt from '../components/ui/Txt';

// Our sister app "Nisibis", a free and ad-free travel and history guide.
// TODO(nisibis): paste the live store URLs below to switch the row on.
const NISIBIS_URL = Platform.select({ ios: '', android: '', default: '' }).trim();

type Question = { ask: 'variety'; to: TrackId } | { ask: 'permission' } | { ask: 'erase' };

export default function SettingsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList, 'Settings'>>();
  const insets = useSafeAreaInsets();
  const { colors: c, mode, setMode } = useTheme();
  const { t, lang, setLang } = useLang();
  const chrome = useChrome();
  const { activeTrack, setActiveTrack, resetProgress } = useProgressStore();
  const settings = useSettingsStore();
  const [question, setQuestion] = useState<Question | null>(null);
  const close = () => setQuestion(null);

  // The switch only moves once the phone has allowed it. iOS never asks twice,
  // so after a refusal the way back is through the phone's own settings.
  const setReminders = async (on: boolean) => {
    if (!on) {
      settings.setNotificationsEnabled(false);
      await cancelDailyReminder();
      return;
    }
    if (!(await requestNotificationPermission())) {
      setQuestion({ ask: 'permission' });
      return;
    }
    settings.setNotificationsEnabled(true);
    await scheduleDailyReminder(settings.reminderHour, lang);
  };
  const setHour = async (hour: number) => {
    settings.setReminderHour(hour);
    if (settings.notificationsEnabled) await scheduleDailyReminder(hour, lang);
  };

  const pickVariety = (id: TrackId) => {
    if (id === activeTrack) return;
    if (getTrack(id).policy.status === 'in_progress') setQuestion({ ask: 'variety', to: id });
    else setActiveTrack(id);
  };
  const switchVariety = (to: TrackId) => {
    setActiveTrack(to);
    haptics.success();
    close();
  };

  const erase = async () => {
    close();
    try {
      await resetProgress();
      haptics.success();
      navigation.popTo('MainTabs', { screen: 'Home' });
    } catch {
      haptics.error();
    }
  };

  return (
    <View style={[s.fill, { backgroundColor: c.wall }]}>
      <SystemBar />
      <View style={[s.head, { borderBottomColor: c.line }]}>
        <TopBar onExit={() => navigation.goBack()} exit="back"><Txt v="lead" accessibilityRole="header">{t.settings.title}</Txt></TopBar>
      </View>
      <ScrollView contentContainerStyle={[s.content, { paddingBottom: insets.bottom + 32 }]} showsVerticalScrollIndicator={false}>
        <View style={s.block} accessibilityRole="radiogroup" accessibilityLabel={t.settings.variety}>
          <Txt v="strong" style={s.label}>{t.settings.variety}</Txt>
          {TRACK_IDS.map((id) => {
            const track = getTrack(id);
            const on = id === activeTrack;
            return (
              <Press key={id} onPress={() => pickVariety(id)} style={[s.variety, { borderTopColor: c.line }]} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={t.settings.varietyA11y(track.endonym, track.label)}>
                <View style={s.fill}>
                  <Txt v="lead">{track.endonym}</Txt>
                  <Txt v="small" color={c.ink2}>{track.policy.status === 'in_progress' ? `${track.label} · ${t.setup.growing}` : track.label}</Txt>
                </View>
                <Lozenge size={26} on={on} />
              </Press>
            );
          })}
        </View>

        <View style={[s.group, { borderTopColor: c.line }]}>
          <Choice label={t.settings.goal} sub={t.settings.goalSub(XP_PER_LESSON)} value={settings.dailyGoalXp} onChange={settings.setDailyGoalXp} options={DAILY_GOAL_OPTIONS.map((xp) => ({ value: xp, label: String(xp), a11y: t.settings.goalA11y(xp) }))} />
          <Toggle label={t.settings.reminder} sub={t.settings.reminderSub} value={settings.notificationsEnabled} onChange={setReminders} />
          {settings.notificationsEnabled && <Choice label={t.settings.reminderTime} value={settings.reminderHour} onChange={setHour} options={REMINDER_TIME_OPTIONS.map((o) => ({ value: o.hour, label: o.label }))} />}
          <Choice
            label={t.settings.cardsFirst}
            value={settings.cardDirection}
            onChange={settings.setCardDirection}
            options={[{ value: 'ku_to_tr_en', label: chrome.taughtName ? sentence(chrome.taughtName) : getTrack(activeTrack).endonym }, { value: 'tr_en_to_ku', label: t.settings.bridgeName }]}
          />
        </View>

        <View style={[s.group, { borderTopColor: c.line }]}>
          <Choice<ThemeMode> label={t.settings.appearance} value={mode} onChange={setMode} options={[{ value: 'system', label: t.settings.system }, { value: 'light', label: t.settings.light }, { value: 'dark', label: t.settings.dark }]} />
          <Choice<Lang> label={t.settings.language} value={lang} onChange={setLang} options={[{ value: 'en', label: t.setup.englishName }, { value: 'tr', label: t.setup.turkishName }]} />
          <Toggle label={t.settings.sounds} value={settings.soundEffectsEnabled} onChange={settings.setSoundEffectsEnabled} />
          <Toggle label={t.settings.haptics} value={settings.hapticsEnabled} onChange={(on) => { settings.setHapticsEnabled(on); if (on) haptics.medium(); }} />
        </View>

        <View style={[s.group, { borderTopColor: c.line }]}>
          {NISIBIS_URL ? (
            <Press onPress={() => Linking.openURL(NISIBIS_URL).catch(() => {})} style={s.link} accessibilityRole="link" accessibilityLabel={`${t.settings.moreApps}: ${t.settings.nisibisTitle}`} accessibilityHint={t.settings.nisibisSub}>
              <View style={s.fill}>
                <Txt v="strong">{t.settings.nisibisTitle}</Txt>
                <Txt v="small" color={c.ink2}>{t.settings.nisibisSub}</Txt>
              </View>
              <Icon name="open" color={c.ink} size={20} />
            </Press>
          ) : null}
          <Txt color={c.ink2} style={s.privacy}>{t.settings.privacy}</Txt>
          <Press onPress={() => setQuestion({ ask: 'erase' })} style={s.erase}><Txt v="strong" color={c.wrongInk}>{t.settings.reset}</Txt></Press>
        </View>
      </ScrollView>

      {question?.ask === 'variety' && (
        <AskSheet title={t.settings.switchTitle} message={t.settings.switchMessage(getTrack(question.to).label)} onClose={close}>
          <Btn label={t.settings.switchConfirm} onPress={() => switchVariety(question.to)} feel="none" />
          <Btn label={t.common.cancel} kind="outline" onPress={close} />
        </AskSheet>
      )}
      {question?.ask === 'permission' && (
        <AskSheet title={t.settings.permTitle} message={t.settings.permMessage} onClose={close}>
          <Btn label={t.settings.openSettings} onPress={() => { close(); Linking.openSettings().catch(() => {}); }} />
          <Btn label={t.common.cancel} kind="outline" onPress={close} />
        </AskSheet>
      )}
      {question?.ask === 'erase' && (
        <AskSheet title={t.settings.resetTitle} message={t.settings.resetMessage} onClose={close}>
          <Btn label={t.settings.resetConfirm} kind="solid" color={c.wrong} textColor={c.onVerdict} onPress={erase} feel="none" />
          <Btn label={t.common.cancel} kind="outline" onPress={close} />
        </AskSheet>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  head: { borderBottomWidth: 1.5 },
  content: { paddingHorizontal: GUTTER, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  block: { paddingTop: 14, paddingBottom: 10 },
  label: { marginBottom: 8 },
  group: { borderTopWidth: 1.5, paddingVertical: 10 },
  variety: { flexDirection: 'row', alignItems: 'center', gap: 16, borderTopWidth: 1.5, paddingVertical: 12 },
  link: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 56, paddingVertical: 8 },
  privacy: { marginTop: 12, marginBottom: 8 },
  erase: { minHeight: 48, justifyContent: 'center', alignSelf: 'flex-start' },
});
