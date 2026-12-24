import React, { useMemo, useState } from 'react';
import { Linking, Platform, ScrollView, StyleSheet, View } from 'react-native';
import * as Updates from 'expo-updates';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import appConfig from '../../app.json';
import { DAILY_GOAL_OPTIONS, GUTTER, MAX_WIDTH, REMINDER_TIME_OPTIONS } from '../theme';
import { ThemeMode, useTheme } from '../theme/themeContext';
import { useLang } from '../i18n/LanguageProvider';
import type { Lang } from '../i18n/types';
import { CONTACT_EMAIL, CREDITS, PRIVACY_POLICY_URL, mailtoUrl } from '../data/about';
import { KMR_RECORDINGS, SPEAKERS, SpeakerId } from '../data/recordings';
import { TrackId, getTrack } from '../data/tracks';
import { useChrome } from '../hooks/useChrome';
import { RootStackParamList } from '../navigation/AppNavigator';
import { TRACK_IDS } from '../stores/progressMigration';
import { hasTrackProgress, useProgressStore } from '../stores/progressStore';
import { changeReminderHour, turnRemindersOff, turnRemindersOn } from '../stores/reminderSync';
import { useSettingsStore } from '../stores/settingsStore';
import { haptics } from '../utils/haptics';
import { smallestPerfectLesson } from '../utils/lessonScoring';
import AskSheet from '../components/ui/AskSheet';
import Btn from '../components/ui/Btn';
import Choice from '../components/ui/Choice';
import Icon from '../components/ui/Icon';
import { sentence } from '../components/ui/Ku';
import { Lozenge } from '../components/ui/Lozenges';
import Press from '../components/ui/Press';
import Row from '../components/ui/Row';
import Sheet from '../components/ui/Sheet';
import SystemBar from '../components/ui/SystemBar';
import TextLink from '../components/ui/TextLink';
import Toggle from '../components/ui/Toggle';
import TopBar from '../components/ui/TopBar';
import Txt from '../components/ui/Txt';

// Our sister app "Nisibis", a free and ad-free travel and history guide.
// TODO(nisibis): paste the live store URLs below to switch the row on.
const NISIBIS_URL = Platform.select({ ios: '', android: '', default: '' }).trim();

/** The version from the store: updates in between are only sent to the same one. The config stands in on the web. */
const APP_VERSION = Updates.runtimeVersion || appConfig.expo.version;

/** Counted by sound file: roj "sun" and roj "day" are one recording. */
const wordsReadBy = (id: SpeakerId): number =>
  new Set(Object.values(KMR_RECORDINGS).filter((r) => r.speaker === id).map((r) => r.clip)).size;

type Question = { ask: 'variety'; to: TrackId } | { ask: 'permission' } | { ask: 'erase'; only?: TrackId } | { ask: 'sources' } | { ask: 'notice'; message: string };

export default function SettingsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList, 'Settings'>>();
  const insets = useSafeAreaInsets();
  const { colors: c, mode, setMode } = useTheme();
  const { t, lang, setLang } = useLang();
  const chrome = useChrome();
  const progress = useProgressStore();
  const { activeTrack, setActiveTrack, resetProgress, resetTrack } = progress;
  const settings = useSettingsStore();
  const [question, setQuestion] = useState<Question | null>(null);
  const close = () => setQuestion(null);
  const nameOf = (id: TrackId) => t.settings.varietyNames[id];
  const lessonXp = useMemo(() => smallestPerfectLesson(getTrack(activeTrack).content), [activeTrack]);

  // The switch only moves once the phone has allowed it. iOS never asks twice,
  // so after a refusal the way back is through the phone's own settings.
  const setReminders = async (on: boolean) => {
    if (!on) await turnRemindersOff();
    else if ((await turnRemindersOn(lang)) === 'denied') setQuestion({ ask: 'permission' });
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

  const erase = async (only?: TrackId) => {
    close();
    if (!(await (only ? resetTrack(only) : resetProgress()))) {
      haptics.error();
      setQuestion({ ask: 'notice', message: t.settings.resetFailed });
      return;
    }
    haptics.success();
    navigation.popTo('MainTabs', { screen: 'Home' });
  };

  const open = (url: string, failed: string) => { Linking.openURL(url).catch(() => setQuestion({ ask: 'notice', message: failed })); };
  // What is needed to find the mistake, and nothing about who found it.
  const report = () => {
    const details = t.mail.details(APP_VERSION, nameOf(activeTrack), t.settings.bridgeName);
    open(mailtoUrl(t.mail.subject, `${t.mail.prompt}\n\n\n\n${details}`), t.mail.failed(CONTACT_EMAIL));
  };
  const write = () => open(mailtoUrl('Fêrbûn', `\n\n\n${t.mail.details(APP_VERSION, nameOf(activeTrack), t.settings.bridgeName)}`), t.mail.failed(CONTACT_EMAIL));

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
              <Press key={id} onPress={() => pickVariety(id)} style={[s.variety, { borderTopColor: c.line }]} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={t.settings.varietyA11y(track.endonym, nameOf(id))}>
                <View style={s.fill}>
                  <Txt v="lead">{track.endonym}</Txt>
                  <Txt v="small" color={c.ink2}>{track.policy.status === 'in_progress' ? `${nameOf(id)} · ${t.setup.growing}` : nameOf(id)}</Txt>
                </View>
                <Lozenge size={26} on={on} />
              </Press>
            );
          })}
        </View>

        <View style={[s.group, { borderTopColor: c.line }]}>
          <Choice label={t.settings.goal} sub={t.settings.goalSub(lessonXp)} value={settings.dailyGoalXp} onChange={settings.setDailyGoalXp} options={DAILY_GOAL_OPTIONS.map((xp) => ({ value: xp, label: String(xp), a11y: t.settings.goalA11y(xp) }))} />
          {Platform.OS !== 'web' && <Toggle label={t.settings.reminder} sub={settings.remindersWanted ? t.settings.reminderBlocked : t.settings.reminderSub} value={settings.notificationsEnabled} onChange={setReminders} />}
          {settings.notificationsEnabled && <Choice label={t.settings.reminderTime} value={settings.reminderHour} onChange={(hour) => changeReminderHour(hour, lang)} options={REMINDER_TIME_OPTIONS.map((o) => ({ value: o.hour, label: o.label }))} />}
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
          <Txt v="strong" accessibilityRole="header" style={s.help}>{t.settings.help}</Txt>
          <Row title={t.settings.report} sub={t.settings.reportSub} onPress={report} accessibilityLabel={`${t.settings.report}. ${t.settings.reportSub}`} />
          <Row title={t.settings.contact} sub={CONTACT_EMAIL} onPress={write} accessibilityLabel={`${t.settings.contact}. ${CONTACT_EMAIL}`} />
          <Row title={t.settings.sources} sub={t.settings.sourcesSub} onPress={() => setQuestion({ ask: 'sources' })} accessibilityLabel={`${t.settings.sources}. ${t.settings.sourcesSub}`} />
          <Row title={t.settings.privacyPolicy} onPress={() => open(PRIVACY_POLICY_URL, t.mail.linkFailed(PRIVACY_POLICY_URL))} accessibilityLabel={t.settings.privacyPolicy} />
          {NISIBIS_URL ? (
            <Press onPress={() => Linking.openURL(NISIBIS_URL).catch(() => {})} style={[s.link, { borderTopColor: c.line }]} accessibilityRole="link" accessibilityLabel={`${t.settings.moreApps}: ${t.settings.nisibisTitle}`} accessibilityHint={t.settings.nisibisSub}>
              <View style={s.fill}>
                <Txt v="strong">{t.settings.nisibisTitle}</Txt>
                <Txt v="small" color={c.ink2}>{t.settings.nisibisSub}</Txt>
              </View>
              <Icon name="open" color={c.ink} size={20} />
            </Press>
          ) : null}
        </View>

        <View style={[s.group, { borderTopColor: c.line }]}>
          <Txt color={c.ink2} style={s.privacy}>{t.settings.privacy}</Txt>
          {TRACK_IDS.filter((id) => hasTrackProgress(progress, id)).map((id) => (
            <Press key={id} onPress={() => setQuestion({ ask: 'erase', only: id })} style={s.erase}><Txt v="strong" color={c.wrongInk}>{t.settings.resetTrack(nameOf(id))}</Txt></Press>
          ))}
          <Press onPress={() => setQuestion({ ask: 'erase' })} style={s.erase}><Txt v="strong" color={c.wrongInk}>{t.settings.reset}</Txt></Press>
          <Txt v="small" color={c.ink2} style={s.version}>{t.settings.version(APP_VERSION)}</Txt>
        </View>
      </ScrollView>

      {question?.ask === 'variety' && (
        <AskSheet title={t.settings.switchTitle} message={`${t.settings.switchMessage(nameOf(question.to))}${question.to === 'ckb' ? ` ${t.setup.ckbNote}` : ''}`} onClose={close}>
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
        <AskSheet
          title={question.only ? t.settings.resetTrackTitle(nameOf(question.only)) : t.settings.resetTitle}
          message={question.only ? t.settings.resetTrackMessage(nameOf(question.only), nameOf(TRACK_IDS.find((id) => id !== question.only)!)) : t.settings.resetMessage}
          onClose={close}
        >
          <Btn label={t.settings.resetConfirm} kind="solid" color={c.wrong} textColor={c.onVerdict} onPress={() => erase(question.only)} feel="none" />
          <Btn label={t.common.cancel} kind="outline" onPress={close} />
        </AskSheet>
      )}
      {question?.ask === 'sources' && (
        <Sheet open onClose={close} footer={<Btn label={t.common.close} kind="outline" onPress={close} />}>
          <Txt v="lead" accessibilityRole="header">{t.settings.sources}</Txt>
          {CREDITS.map((credit) => (
            <View key={credit.title} style={[s.credit, { borderTopColor: c.line }]} accessible>
              <Txt v="strong">{credit.title}</Txt>
              {credit.author ? <Txt>{credit.author}</Txt> : null}
              <Txt v="small" color={c.ink2}>{credit.use[lang]}</Txt>
            </View>
          ))}
          <Txt v="lead" accessibilityRole="header" style={s.speakers}>{t.settings.speakers}</Txt>
          <Txt v="small" color={c.ink2} style={s.speakersNote}>{t.settings.speakersNote}</Txt>
          {(Object.keys(SPEAKERS) as SpeakerId[]).map((id) => {
            const { name, licence, licenceUrl } = SPEAKERS[id];
            return (
              <View key={id} style={[s.credit, s.speaker, { borderTopColor: c.line }]}>
                <View accessible>
                  <Txt v="strong">{name}</Txt>
                  <Txt v="small" color={c.ink2}>{t.settings.speakerWords(wordsReadBy(id))}</Txt>
                </View>
                <TextLink label={licence} accessibilityLabel={t.settings.speakerLicenseA11y(name, licence)} onPress={() => open(licenceUrl, t.mail.linkFailed(licenceUrl))} />
              </View>
            );
          })}
        </Sheet>
      )}
      {question?.ask === 'notice' && (
        <Sheet open onClose={close} footer={<Btn label={t.common.close} kind="outline" onPress={close} />}>
          <Txt v="strong" selectable>{question.message}</Txt>
        </Sheet>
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
  help: { marginTop: 8, marginBottom: 10 },
  link: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 68, paddingVertical: 8, borderTopWidth: 1 },
  privacy: { marginTop: 12, marginBottom: 8 },
  erase: { minHeight: 48, justifyContent: 'center', alignSelf: 'flex-start' },
  version: { marginTop: 14 },
  credit: { borderTopWidth: 1, paddingVertical: 12, marginTop: 0 },
  speakers: { marginTop: 20 },
  speakersNote: { marginTop: 4, marginBottom: 14 },
  speaker: { paddingBottom: 0 },
});
