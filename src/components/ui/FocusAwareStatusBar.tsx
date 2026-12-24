import React from 'react';
import { useIsFocused } from '@react-navigation/native';
import SystemBar from './SystemBar';

/**
 * The status bar for screens inside the tabs, set only while the screen is in front.
 *
 * React Native's <StatusBar> is a stack where the most recently *mounted*
 * instance wins. Tab screens stay mounted when you switch tabs, so a plain one
 * on a background tab could keep its (wrong) style.
 */
export default function FocusAwareStatusBar() {
  return useIsFocused() ? <SystemBar /> : null;
}
