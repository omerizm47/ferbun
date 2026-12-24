import React from 'react';
import { StatusBar } from 'react-native';
import { useTheme } from '../../theme/themeContext';

/**
 * The phone's status bar: clear, so the page runs up behind it, with icons
 * that read on what is there. `over` names that ground when it is not the wall.
 */
export default function SystemBar({ over }: { over?: 'dark' | 'light' }) {
  const { scheme } = useTheme();
  return <StatusBar translucent backgroundColor="transparent" barStyle={(over ?? scheme) === 'dark' ? 'light-content' : 'dark-content'} />;
}
