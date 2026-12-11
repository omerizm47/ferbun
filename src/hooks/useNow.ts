import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { useIsFocused } from '@react-navigation/native';

const HOUR = 60 * 60 * 1000;

/**
 * A timestamp for "now" that refreshes when the screen gains focus, when the
 * app returns to the foreground, and when the local day rolls over. Screens
 * that show day-dependent state (daily goal, reviews due, greeting, streak)
 * derive it from this, so they never keep showing yesterday after the phone
 * was locked overnight.
 */
export function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  const isFocused = useIsFocused();

  useEffect(() => {
    if (isFocused) setNow(Date.now());
  }, [isFocused]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') setNow(Date.now());
    });
    return () => sub.remove();
  }, []);

  // Wake at the next local midnight (in steps of at most 1h, since long timers are unreliable
  // on some Android devices) so an open screen crosses into the new day.
  useEffect(() => {
    const d = new Date(now);
    const nextMidnight = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 0, 0, 1).getTime();
    const id = setTimeout(() => setNow(Date.now()), Math.max(1000, Math.min(nextMidnight - Date.now(), HOUR)));
    return () => clearTimeout(id);
  }, [now]);

  return now;
}
