import { useNavigation, usePreventRemove } from '@react-navigation/native';

/**
 * Closing a running session halfway ends it here first, so the learner sees what
 * it came to: with the button, Android's back or a gesture that closes the
 * screen. An action that leads somewhere else (a tapped reminder puts its word in
 * place of this screen) goes ahead as soon as the session is saved.
 */
export function useSummaryFirst(running: boolean, end: () => void) {
  const navigation = useNavigation();
  usePreventRemove(running, ({ data: { action } }) => {
    end();
    if (action.type !== 'GO_BACK' && action.type !== 'POP') navigation.dispatch(action);
  });
}
