import React from 'react';
import { StatusBar, StatusBarProps } from 'react-native';
import { useIsFocused } from '@react-navigation/native';

/**
 * Status bar settings that apply only while the screen is focused.
 *
 * React Native's <StatusBar> is a stack where the most recently *mounted*
 * instance wins. Tab screens stay mounted when you switch tabs, so a plain
 * <StatusBar> on a background tab could keep its (wrong) style — white icons
 * on a cream screen, or dark icons on the orange header. Rendering it only
 * while focused makes the visible screen always decide.
 */
export default function FocusAwareStatusBar(props: StatusBarProps) {
  const isFocused = useIsFocused();
  return isFocused ? <StatusBar {...props} /> : null;
}
