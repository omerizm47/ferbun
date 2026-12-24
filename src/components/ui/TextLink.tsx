import React from 'react';
import { StyleSheet } from 'react-native';
import { useColors } from '../../theme/themeContext';
import Press from './Press';
import Txt from './Txt';

interface Props {
  label: string;
  /** Said by a screen reader where the label alone does not tell what opens. */
  accessibilityLabel?: string;
  onPress: () => void;
}

/** A line of small print that opens a page. Tall enough for a finger. */
export default function TextLink({ label, accessibilityLabel, onPress }: Props) {
  const c = useColors();
  return (
    <Press onPress={onPress} feel="none" style={s.link} accessibilityRole="link" accessibilityLabel={accessibilityLabel ?? label}>
      <Txt v="small" color={c.ink2} style={s.text}>{label}</Txt>
    </Press>
  );
}

const s = StyleSheet.create({ link: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' }, text: { textDecorationLine: 'underline' } });
