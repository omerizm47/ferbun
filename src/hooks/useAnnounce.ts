import { useEffect } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

/**
 * Speaks a line to VoiceOver or TalkBack without moving the reading cursor.
 * Silent when no screen reader is on. For things a sighted learner sees appear
 * elsewhere on the screen: a verdict, a matched pair, a sentence being built.
 */
export function announce(text: string): void {
  if (!text) return;
  // Queued on iOS: VoiceOver is usually still reading the control that was just
  // tapped, and an unqueued announcement would be dropped.
  if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibilityWithOptions(text, { queue: true });
  else AccessibilityInfo.announceForAccessibility(text);
}

/** Announces `text` when the component appears and again whenever it changes. */
export function useAnnounce(text: string): void {
  useEffect(() => { announce(text); }, [text]);
}
