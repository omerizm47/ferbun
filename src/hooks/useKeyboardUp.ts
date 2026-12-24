import { useEffect, useState } from 'react';
import { Keyboard, Platform } from 'react-native';

/**
 * Whether the keyboard is up, on Android, where it can take room away from the
 * page. Always false on iOS, where it slides over the page instead.
 */
export function useKeyboardUp(): boolean {
  const [up, setUp] = useState(() => Platform.OS === 'android' && Keyboard.isVisible());
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const shown = Keyboard.addListener('keyboardDidShow', () => setUp(true));
    const hidden = Keyboard.addListener('keyboardDidHide', () => setUp(false));
    return () => { shown.remove(); hidden.remove(); };
  }, []);
  return up;
}
