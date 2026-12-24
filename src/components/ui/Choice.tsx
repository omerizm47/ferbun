import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useColors } from '../../theme/themeContext';
import Press from './Press';
import Txt from './Txt';

/** One of a few, all in view. The chosen one is dyed, with an orange tooth at its foot. */
export default function Choice<T extends string | number>({ label, sub, options, value, onChange }: {
  label: string;
  sub?: string;
  options: readonly { value: T; label: string; a11y?: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const c = useColors();
  return (
    <View style={s.block}>
      <View style={s.words}>
        <Txt v="strong">{label}</Txt>
        {sub ? <Txt v="small" color={c.ink2}>{sub}</Txt> : null}
      </View>
      <View style={[s.row, { borderColor: c.ink2 }]} accessibilityRole="radiogroup" accessibilityLabel={label}>
        {options.map((o, i) => {
          const on = o.value === value;
          return (
            <Press
              key={o.value}
              onPress={() => onChange(o.value)}
              style={[s.cell, i > 0 && { borderLeftWidth: 1.5, borderLeftColor: c.ink2 }, on && { backgroundColor: c.block }]}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              accessibilityLabel={o.a11y ?? o.label}
            >
              <Txt v={on ? 'strong' : 'body'} color={on ? c.onBlock : c.ink} center>{o.label}</Txt>
              {on && <View style={s.tooth}><Svg width={16} height={7} viewBox="0 0 16 7"><Path d="M0 7L8 0L16 7Z" fill={c.count} /></Svg></View>}
            </Press>
          );
        })}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  block: { paddingVertical: 12 },
  words: { marginBottom: 8 },
  row: { flexDirection: 'row', borderWidth: 1.5 },
  cell: { flex: 1, minHeight: 50, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, paddingVertical: 10 },
  tooth: { position: 'absolute', bottom: 0 },
});
