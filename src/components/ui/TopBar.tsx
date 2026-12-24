import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '../../theme/themeContext';
import { useT } from '../../i18n/LanguageProvider';
import Icon from './Icon';
import Press from './Press';

/** The way out is always top left. What sits beside it depends on the screen. */
export default function TopBar({ onExit, exit = 'close', exitLabel, children, right }: {
  onExit: () => void;
  exit?: 'close' | 'back';
  exitLabel?: string;
  children?: React.ReactNode;
  right?: React.ReactNode;
}) {
  const c = useColors();
  const t = useT();
  const insets = useSafeAreaInsets();
  return (
    <View style={[s.bar, { paddingTop: insets.top + 6 }]}>
      <Press onPress={onExit} style={s.exit} accessibilityLabel={exitLabel ?? (exit === 'close' ? t.common.close : t.common.goBack)} hitSlop={6}>
        <Icon name={exit} color={c.ink} />
      </Press>
      <View style={s.middle}>{children}</View>
      <View style={s.right}>{right}</View>
    </View>
  );
}

const s = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingBottom: 6 },
  exit: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  middle: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  right: { flexShrink: 1, minWidth: 48, minHeight: 48, alignItems: 'flex-end', justifyContent: 'center' },
});
