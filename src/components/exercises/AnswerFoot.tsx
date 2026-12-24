import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GUTTER, MAX_WIDTH } from '../../theme';
import { useT } from '../../i18n/LanguageProvider';
import Btn from '../ui/Btn';

/** Under every question that is built or typed: a way on for the stuck on the left, Check on the right. */
export default function AnswerFoot({ onCheck, onDontKnow, disabled, tight, low, children }: {
  onCheck: () => void;
  onDontKnow: () => void;
  /** There is nothing to check yet. */
  disabled?: boolean;
  /** The keyboard stands right below, so no room is kept for the edge of the phone. */
  tight?: boolean;
  /** Room is short, so it takes as little as a thumb allows. */
  low?: boolean;
  children?: React.ReactNode;
}) {
  const t = useT();
  const insets = useSafeAreaInsets();
  return (
    <View style={[s.foot, { paddingBottom: tight ? 10 : insets.bottom + 14 }, low && s.lowFoot]}>
      {children}
      <View style={s.pair}>
        <Btn label={t.exercises.dontKnow} kind="outline" onPress={onDontKnow} style={[s.half, low && s.lowBtn]} feel="none" />
        <Btn label={t.common.check} onPress={onCheck} disabled={disabled} style={[s.half, low && s.lowBtn]} feel="none" />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  foot: { paddingHorizontal: GUTTER, paddingTop: 10, gap: 12, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  pair: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
  lowFoot: { paddingTop: 6, gap: 8, paddingBottom: 6 },
  lowBtn: { minHeight: 46, paddingVertical: 6 },
});
