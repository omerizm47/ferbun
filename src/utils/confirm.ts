import { Alert, Platform } from 'react-native';

/**
 * Cross-platform "are you sure?" prompt. Native uses the system Alert; the web
 * build (where react-native-web's Alert is a no-op) uses window.confirm, so a
 * guarded action can never become impossible to perform.
 */
export function confirmDestructive(opts: {
  title: string;
  message: string;
  cancelText: string;
  confirmText: string;
  onConfirm: () => void;
}): void {
  if (Platform.OS === 'web') {
    const ok = typeof window !== 'undefined' && typeof window.confirm === 'function'
      ? window.confirm(`${opts.title}\n\n${opts.message}`)
      : true;
    if (ok) opts.onConfirm();
    return;
  }
  Alert.alert(opts.title, opts.message, [
    { text: opts.cancelText, style: 'cancel' },
    { text: opts.confirmText, style: 'destructive', onPress: opts.onConfirm },
  ]);
}
