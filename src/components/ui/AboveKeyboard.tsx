import React from 'react';
import { KeyboardAvoidingView, KeyboardAvoidingViewProps, Platform } from 'react-native';
import { useKeyboardUp } from '../../hooks/useKeyboardUp';

/**
 * Keeps its content above the keyboard and gives the room back afterwards.
 *
 * When an app draws edge to edge, Android reports a hidden keyboard as though
 * it still stood on the navigation bar, and everything would stay floating that
 * far from the bottom. So on Android it only makes room while the keyboard is up.
 */
export default function AboveKeyboard(props: Omit<KeyboardAvoidingViewProps, 'behavior'>) {
  const up = useKeyboardUp();
  return <KeyboardAvoidingView {...props} behavior={Platform.OS === 'ios' ? 'padding' : up ? 'height' : undefined} />;
}
