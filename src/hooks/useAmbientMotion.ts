import { useCallback, useContext, useSyncExternalStore } from 'react';
import { NavigationContext } from '@react-navigation/native';
import { useReducedMotion } from './useReducedMotion';

/**
 * Whether an endless decorative animation may run right now: its screen is the
 * one being looked at, and the learner has not asked for reduced motion. Tab
 * screens stay mounted when you leave them, so without this every visited tab
 * keeps its sun turning behind a lesson.
 *
 * Reads the navigation context directly rather than through useIsFocused,
 * which throws outside a navigator: the splash draws the same decorations
 * before there is one.
 */
export function useAmbientMotion(): boolean {
  const navigation = useContext(NavigationContext);
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (!navigation) return () => {};
      const offFocus = navigation.addListener('focus', onChange);
      const offBlur = navigation.addListener('blur', onChange);
      return () => { offFocus(); offBlur(); };
    },
    [navigation],
  );
  const isFocused = useCallback(() => (navigation ? navigation.isFocused() : true), [navigation]);
  const focused = useSyncExternalStore(subscribe, isFocused, isFocused);
  const reducedMotion = useReducedMotion();
  return focused && !reducedMotion;
}
