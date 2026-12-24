import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useColors } from '../../theme/themeContext';
import Icon from './Icon';
import Press from './Press';
import Txt from './Txt';

interface Props {
  art?: React.ReactNode;
  /** In the language the learner reads, because this is a line to choose from. */
  title: string;
  sub?: string;
  /** Stands before the arrow: a count, a tick, a meter. */
  end?: React.ReactNode;
  /** Not open yet: a lock takes the place of the arrow. */
  locked?: boolean;
  /** Nothing happens on a tap, so it must not feel or sound as if something did. */
  disabled?: boolean;
  /** On a ground of its own, for a line that stands alone. */
  boxed?: boolean;
  onPress: () => void;
  accessibilityLabel: string;
}

/** Every line that can be tapped looks like this one: an arrow means "go on", a lock means "not yet". */
export default function Row({ art, title, sub, end, locked, disabled, boxed, onPress, accessibilityLabel }: Props) {
  const c = useColors();
  return (
    <Press onPress={onPress} disabled={disabled} style={[s.row, { borderColor: c.line }, boxed ? [s.boxed, { backgroundColor: c.raised }] : s.listed]} accessibilityLabel={accessibilityLabel}>
      {art}
      <View style={s.text}>
        <Txt v="strong" color={locked ? c.ink2 : c.ink}>{title}</Txt>
        {sub ? <Txt v="small" color={c.ink2}>{sub}</Txt> : null}
      </View>
      {end}
      <Icon name={locked ? 'lock' : 'chevron'} color={c.ink2} size={20} weight={2.2} />
    </Press>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 68, paddingVertical: 11 },
  listed: { borderTopWidth: 1 },
  boxed: { borderWidth: 1.5, paddingHorizontal: 16 },
  text: { flex: 1 },
});
