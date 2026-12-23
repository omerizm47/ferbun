import { Alert, AlertButton, Platform } from 'react-native';

interface Question {
  title: string;
  message: string;
  cancelText: string;
  confirmText: string;
  onConfirm: () => void;
}

/**
 * Cross-platform "are you sure?" prompt. Native uses the system Alert; the web
 * build (where react-native-web's Alert is a no-op) uses window.confirm, so a
 * guarded action can never become impossible to perform.
 *
 * On Android the back button and a tap outside close it, which React Native
 * leaves off by default. That equals cancel: nothing runs.
 */
function ask(q: Question, style: AlertButton['style']): void {
  if (Platform.OS === 'web') {
    const ok = typeof window !== 'undefined' && typeof window.confirm === 'function'
      ? window.confirm(`${q.title}\n\n${q.message}`)
      : true;
    if (ok) q.onConfirm();
    return;
  }
  Alert.alert(
    q.title,
    q.message,
    [
      { text: q.cancelText, style: 'cancel' },
      { text: q.confirmText, style, onPress: q.onConfirm },
    ],
    { cancelable: true },
  );
}

/** Ask before something that cannot be taken back. */
export const confirmDestructive = (q: Question): void => ask(q, 'destructive');

/** Ask before something harmless, such as leaving for the system settings. */
export const confirmAction = (q: Question): void => ask(q, 'default');

/** Tell the learner something that needs no choice, on the web build too. */
export function showNotice({ title, message, closeText }: { title: string; message: string; closeText: string }): void {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') window.alert?.(`${title}\n\n${message}`);
    return;
  }
  Alert.alert(title, message, [{ text: closeText }], { cancelable: true });
}
