import React, { useState } from 'react';
import { Linking, Platform, StyleSheet, Text, View } from 'react-native';
import { DAILY_GOAL_OPTIONS, FONT_SIZE, REMINDER_TIME_OPTIONS, SPACING } from '../../theme';
import { useColors } from '../../theme/ThemeProvider';
import { useLang } from '../../i18n/LanguageProvider';
import { trackSwitchMessage } from '../../i18n/content';
import { TrackId, getTrack } from '../../data/tracks';
import { useChrome } from '../../hooks/useChrome';
import { TRACK_IDS } from '../../stores/progressMigration';
import { useProgressStore } from '../../stores/progressStore';
import { changeReminderHour, turnRemindersOff, turnRemindersOn } from '../../stores/reminderSync';
import { useSettingsStore } from '../../stores/settingsStore';
import { confirmAction } from '../../utils/confirm';
import { haptics } from '../../utils/haptics';
import Dialog from './Dialog';
import { Card, Field, Options, Section, SwitchRow } from './controls';

/** What is taught and how: the variety, the daily plan, and the flashcards. */
export default function LearningSettings() {
  const c = useColors();
  const { t, lang } = useLang();
  const chrome = useChrome();
  const activeTrack = useProgressStore((st) => st.activeTrack);
  const setActiveTrack = useProgressStore((st) => st.setActiveTrack);
  const { dailyGoalXp, setDailyGoalXp, notificationsEnabled, remindersWanted, reminderHour, cardDirection, setCardDirection } = useSettingsStore();
  const [pendingTrack, setPendingTrack] = useState<TrackId | null>(null);

  // Switching away parks the current track's maps rather than dropping them, so
  // the confirm can promise the progress comes back.
  const onPickTrack = (id: TrackId) => {
    if (getTrack(id).policy.status === 'in_progress') setPendingTrack(id);
    else setActiveTrack(id);
  };
  const confirmTrackSwitch = () => {
    if (pendingTrack) setActiveTrack(pendingTrack);
    setPendingTrack(null);
    haptics.success();
  };

  const onToggleReminders = async (wanted: boolean) => {
    if (!wanted) return turnRemindersOff();
    if ((await turnRemindersOn(lang)) === 'on') return;
    confirmAction({
      title: t.reminders.permTitle,
      message: t.reminders.permMessage,
      cancelText: t.common.cancel,
      confirmText: t.reminders.openSettings,
      onConfirm: () => { Linking.openSettings().catch(() => {}); },
    });
  };

  const bridgeName = lang === 'tr' ? t.language.turkishName : t.language.englishName;
  const arrow = (from: string, to: string) => (chrome.taughtName ? `${from} → ${to}` : undefined);

  return (
    <Section title={t.profile.learningSettings}>
      <Card>
        <Field label={t.track.settingTitle}>
          <Options
            value={activeTrack}
            onChange={onPickTrack}
            options={TRACK_IDS.map((id) => {
              const { endonym, policy } = getTrack(id);
              return {
                value: id,
                taught: endonym,
                label: t.track.names[id],
                tag: policy.status === 'in_progress' ? t.track.inProgress : undefined,
                accessibilityLabel: t.track.optionA11y(endonym, t.track.names[id]),
              };
            })}
          />
        </Field>

        <Field label={t.reminders.goalPickerTitle}>
          <Options
            wrap
            value={dailyGoalXp}
            onChange={setDailyGoalXp}
            options={DAILY_GOAL_OPTIONS.map((xp) => ({ value: xp as number, label: String(xp), accessibilityLabel: `${xp} XP` }))}
          />
        </Field>

        {/* The web build cannot schedule notifications. */}
        {Platform.OS !== 'web' && (
          <View>
            <SwitchRow
              title={t.reminders.remindersLabel}
              sub={remindersWanted && !notificationsEnabled ? t.reminders.blocked : t.reminders.remindersSub}
              value={notificationsEnabled}
              onChange={onToggleReminders}
            />
            {notificationsEnabled && (
              <Field label={t.reminders.reminderTime}>
                <Options
                  wrap
                  value={reminderHour}
                  onChange={(hour) => { changeReminderHour(hour, lang); }}
                  options={REMINDER_TIME_OPTIONS.map(({ hour, label }) => ({ value: hour, label, accessibilityLabel: label }))}
                />
              </Field>
            )}
          </View>
        )}

        <Field label={t.profile.prefCardDirection}>
          <Options
            value={cardDirection}
            onChange={setCardDirection}
            options={[
              { value: 'ku_to_tr_en', taught: arrow(chrome.taughtName, bridgeName), label: t.profile.prefCardDirKuTrEn, accessibilityLabel: t.profile.prefCardDirKuTrEn },
              { value: 'tr_en_to_ku', taught: arrow(bridgeName, chrome.taughtName), label: t.profile.prefCardDirTrEnKu, accessibilityLabel: t.profile.prefCardDirTrEnKu },
            ]}
          />
        </Field>
      </Card>

      {/* Asked before moving to a variety whose content is not signed off yet. */}
      <Dialog visible={pendingTrack !== null} onClose={() => setPendingTrack(null)} confirmLabel={t.track.switchConfirm} onConfirm={confirmTrackSwitch}>
        <Text style={[s.title, { color: c.midnight[800] }]} accessibilityRole="header">{t.track.switchTitle}</Text>
        <Text style={[s.message, { color: c.gray[600] }]}>{pendingTrack ? trackSwitchMessage(getTrack(pendingTrack), t) : ''}</Text>
      </Dialog>
    </Section>
  );
}

const s = StyleSheet.create({
  title: { fontSize: FONT_SIZE.lg, fontWeight: '800' },
  message: { fontSize: FONT_SIZE.sm, lineHeight: 20, marginTop: SPACING.sm },
});
