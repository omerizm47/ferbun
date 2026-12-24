import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useColors } from '../../theme/themeContext';
import Sheet from './Sheet';
import Txt from './Txt';

/** A question to answer before something is changed or lost. The buttons are the children, filled above outline. */
export default function AskSheet({ title, message, onClose, children }: { title: string; message: string; onClose: () => void; children: React.ReactNode }) {
  const c = useColors();
  return (
    <Sheet open onClose={onClose} footer={<View style={s.answers}>{children}</View>}>
      <Txt v="lead" accessibilityRole="header">{title}</Txt>
      <Txt color={c.ink2} style={s.message}>{message}</Txt>
    </Sheet>
  );
}

const s = StyleSheet.create({ answers: { gap: 10 }, message: { marginTop: 6, marginBottom: 8 } });
