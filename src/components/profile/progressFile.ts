import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

/** Far more than years of progress take up. A video picked by mistake is not read into memory. */
const MAX_BYTES = 5_000_000;

const pad = (n: number) => String(n).padStart(2, '0');

/** ferbun-2026-12-23.json, by the learner's own calendar. */
export const backupFileName = (now: Date = new Date()): string =>
  `ferbun-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`;

const BACKUP_NAME = /^ferbun-\d{4}-\d{2}-\d{2}\.json$/;

/** What cannot be deleted stays in the cache, which the system empties by itself. Nothing else depends on it. */
function discard(file: File): void {
  try {
    file.delete();
  } catch (e) {
    console.warn('Failed to delete a file from the cache:', e);
  }
}

/**
 * Delete the backup files written here before: they hold the learner's name and
 * everything they did. Not done as soon as a file was shared, because the app
 * that receives it may still be reading it.
 */
export function clearBackups(): void {
  try {
    for (const entry of Paths.cache.list()) {
      if (entry instanceof File && BACKUP_NAME.test(entry.name)) discard(entry);
    }
  } catch (e) {
    console.warn('Failed to look for old backup files:', e);
  }
}

/**
 * Write the exported progress to a file and open the share sheet, from which the
 * learner puts it where they want. Rejects when the file or the sheet fails; the
 * sheet does not say whether the file was kept or the sheet was closed.
 */
export async function shareBackup(progress: string): Promise<void> {
  clearBackups();
  const file = new File(Paths.cache, backupFileName());
  file.create({ overwrite: true });
  // Letters outside ASCII are escaped, so no mail or cloud service on the way,
  // and no guess at the encoding when the file is read again, can damage a name.
  file.write(progress.replace(/[^\x00-\x7F]/g, (ch) => `\\u${ch.charCodeAt(0).toString(16).padStart(4, '0')}`));
  if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing is not available');
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json' });
}

/**
 * Let the learner pick a file and return its text, or null when they changed
 * their mind. Rejects when it cannot be read.
 */
export async function pickBackup(): Promise<string | null> {
  // Every type, because Android and cloud drives do not agree on the type of a
  // .json file and would gray out the very file that is wanted. What is inside
  // is checked by parseProgressFile.
  const picked = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
  if (picked.canceled) return null;
  // The picker's own copy in the cache, never the learner's file.
  const file = new File(picked.assets[0].uri);
  try {
    if (file.size > MAX_BYTES) return '{}'; // read as "not a progress file"
    return await file.text();
  } finally {
    discard(file);
  }
}
