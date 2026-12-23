import React, { useRef } from 'react';
import { Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useLang } from '../../i18n/LanguageProvider';
import type { TrackId } from '../../data/tracks';
import { TRACK_IDS } from '../../stores/progressMigration';
import { hasTrackProgress, useProgressStore } from '../../stores/progressStore';
import { ImportFailure, parseProgressFile } from '../../stores/progressTransfer';
import { confirmDestructive, showNotice } from '../../utils/confirm';
import { haptics } from '../../utils/haptics';
import { clearBackups, pickBackup, shareBackup } from './progressFile';
import { Card, LinkRow, Section } from './controls';

/** There are no accounts, so the learner's own file is the only copy they can carry around. */
export default function DataSection() {
  const navigation = useNavigation();
  const { t, lang } = useLang();
  const exportProgress = useProgressStore((s) => s.exportProgress);
  const importProgress = useProgressStore((s) => s.importProgress);
  const resetProgress = useProgressStore((s) => s.resetProgress);
  const resetTrack = useProgressStore((s) => s.resetTrack);
  // As text, which is equal to itself: a new list on every change would render without end.
  const started = useProgressStore((s) => TRACK_IDS.filter((id) => hasTrackProgress(s, id)).join());

  // A second tap before the system sheet is up would ask for a second sheet,
  // which fails. Not a "busy" flag: iOS does not always report a closed sheet.
  const openedAt = useRef(0);
  const once = (open: () => Promise<void>) => () => {
    if (Date.now() - openedAt.current < 1000) return;
    openedAt.current = Date.now();
    open();
  };

  const fail = (title: string, message: string) => {
    haptics.error();
    showNotice({ title, message, closeText: t.common.close });
  };
  const failImport = (reason: ImportFailure) => fail(t.storage.importFailedTitle, t.storage.importFailed[reason]);

  const save = async () => {
    try {
      await shareBackup(exportProgress());
    } catch (e) {
      console.warn('Failed to save a backup file:', e);
      fail(t.storage.saveFailedTitle, t.storage.saveFailedMessage);
    }
  };

  const restore = async () => {
    let text: string | null;
    try {
      text = await pickBackup();
    } catch (e) {
      console.warn('Failed to read a backup file:', e);
      return failImport('unreadable');
    }
    if (text === null) return;
    const file = parseProgressFile(text);
    if (!file.ok) return failImport(file.reason);

    const { lessons, words, stories, exportedAt } = file.summary;
    const savedOn = exportedAt && new Date(exportedAt).toLocaleDateString(lang === 'tr' ? 'tr-TR' : 'en-US', { day: 'numeric', month: 'long', year: 'numeric' });
    const content = text;
    confirmDestructive({
      title: t.storage.importTitle,
      message: [t.storage.importMessage(lessons, words, stories), savedOn && t.storage.importSavedOn(savedOn)].filter(Boolean).join(' '),
      cancelText: t.common.cancel,
      confirmText: t.storage.importConfirm,
      onConfirm: async () => {
        const result = await importProgress(content);
        if (!result.ok) return failImport(result.reason);
        haptics.success();
        showNotice({ title: t.storage.importDoneTitle, message: t.storage.importDoneMessage, closeText: t.common.close });
      },
    });
  };

  const reset = () =>
    confirmDestructive({
      title: t.profile.resetTitle,
      message: t.profile.resetMessage,
      cancelText: t.common.cancel,
      confirmText: t.profile.resetConfirm,
      onConfirm: async () => {
        if (!(await resetProgress())) return fail(t.profile.resetFailedTitle, t.profile.resetFailedMessage);
        if (Platform.OS !== 'web') clearBackups();
        haptics.success();
        navigation.navigate('Home' as never);
      },
    });

  const resetOne = (id: TrackId) => {
    const name = t.track.names[id];
    const others = TRACK_IDS.filter((other) => other !== id).map((other) => t.track.names[other]).join(', ');
    confirmDestructive({
      title: t.profile.resetTrackTitle(name),
      message: t.profile.resetTrackMessage(name, others),
      cancelText: t.common.cancel,
      confirmText: t.profile.resetConfirm,
      onConfirm: async () => {
        if (!(await resetTrack(id))) return fail(t.profile.resetFailedTitle, t.profile.resetFailedMessage);
        if (Platform.OS !== 'web') clearBackups();
        haptics.success();
        showNotice({ title: t.profile.resetTrackDoneTitle(name), message: t.profile.resetTrackDoneMessage, closeText: t.common.close });
      },
    });
  };

  return (
    <Section title={t.profile.yourData}>
      <Card>
        {/* The web build has neither a file system nor a share sheet for files. */}
        {Platform.OS !== 'web' && (
          <LinkRow icon="download-outline" title={t.storage.saveFile} sub={t.storage.saveFileSub} onPress={once(save)} />
        )}
        {Platform.OS !== 'web' && (
          <LinkRow icon="folder-open-outline" title={t.storage.restoreFile} sub={t.storage.restoreFileSub} onPress={once(restore)} />
        )}
        {TRACK_IDS.filter((id) => started.split(',').includes(id)).map((id) => (
          <LinkRow
            key={id}
            icon="refresh-outline"
            title={t.profile.resetTrack(t.track.names[id])}
            sub={t.profile.resetTrackSub}
            onPress={() => resetOne(id)}
            danger
          />
        ))}
        <LinkRow icon="trash-outline" title={t.profile.reset} onPress={reset} danger />
      </Card>
    </Section>
  );
}
