import { Linking } from 'react-native';
import type { UiStrings } from '../i18n/types';
import { showNotice } from './confirm';

/** Open a web page in the browser. Where that fails the learner gets its address instead of nothing. */
export async function openPage(url: string, t: UiStrings): Promise<void> {
  try {
    await Linking.openURL(url);
  } catch {
    showNotice({ title: t.about.linkFailedTitle, message: t.about.linkFailedMessage(url), closeText: t.common.close });
  }
}
