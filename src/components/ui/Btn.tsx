import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useColors } from '../../theme/themeContext';
import Press from './Press';
import Txt from './Txt';

interface Props {
  label: string;
  /** A short line above the button, such as the title of the lesson it starts. */
  over?: string;
  onPress: () => void;
  /** action: orange, the one thing to do next. solid: a filled button in any colour. outline: the way out. */
  kind?: 'action' | 'solid' | 'outline';
  color?: string;
  textColor?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  /** Exercises play their own right/wrong feedback, so their button stays quiet. */
  feel?: 'medium' | 'none';
  /** What it does, in full, when the label leans on what is around it. */
  accessibilityLabel?: string;
  accessibilityHint?: string;
}

const TIP = 20;

/** Buttons are medallions: a stretched hexagon, the shape every lesson is woven in. */
export default function Btn({ label, over, onPress, kind = 'action', color, textColor, disabled, style, feel = 'medium', accessibilityLabel, accessibilityHint }: Props) {
  const c = useColors();
  const outline = kind === 'outline';
  const ground = color ?? (kind === 'action' ? c.action : outline ? c.ink2 : c.block);
  const ink = textColor ?? (kind === 'action' ? c.onAction : outline ? c.ink : c.onBlock);
  const oneWord = !label.includes(' ');
  const button = (
    <Press onPress={onPress} disabled={disabled} feel={feel} style={[s.btn, disabled && s.disabled, style]} accessibilityLabel={accessibilityLabel ?? (over ? `${over}: ${label}` : label)} accessibilityHint={accessibilityHint} accessibilityState={{ disabled: !!disabled }}>
      <View style={s.shape}>
        <Tip color={ground} outline={outline} />
        <View style={[s.body, outline ? { borderTopWidth: 2, borderBottomWidth: 2, borderColor: ground } : { backgroundColor: ground }]} />
        <Tip color={ground} outline={outline} right />
      </View>
      {/* Lies over the points too, where the button is widest. A single word gets smaller before it is broken in two. */}
      <Txt v="strong" color={ink} center numberOfLines={oneWord ? 1 : 2} adjustsFontSizeToFit={oneWord} style={kind === 'action' && s.large}>{label}</Txt>
    </Press>
  );
  // The button already says this line to a screen reader.
  return over ? <View><Txt color={c.ink2} center numberOfLines={1} style={s.over} accessible={false} importantForAccessibility="no">{over}</Txt>{button}</View> : button;
}

function Tip({ color, outline, right }: { color: string; outline: boolean; right?: boolean }) {
  // The point overlaps the body by a pixel so no seam shows between them. The drawing
  // is laid over its box: in the flow, 100% of a height not known yet is the whole screen.
  return (
    <View style={[s.tip, right ? { marginLeft: -1 } : { marginRight: -1 }]}>
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" viewBox="0 0 20 56" preserveAspectRatio="none">
        {outline
          ? <Path d={right ? 'M0 1H1L18.8 28L1 55H0' : 'M20 1H19L1.2 28L19 55H20'} stroke={color} strokeWidth={2} fill="none" />
          : <Path d={right ? 'M0 0H1L20 28L1 56H0Z' : 'M20 0H19L0 28L19 56H20Z'} fill={color} />}
      </Svg>
    </View>
  );
}

const s = StyleSheet.create({
  btn: { minHeight: 56, justifyContent: 'center', paddingVertical: 10, paddingHorizontal: 6 },
  shape: { ...StyleSheet.absoluteFillObject, flexDirection: 'row' },
  body: { flex: 1 },
  tip: { width: TIP },
  large: { fontSize: 19, lineHeight: 26 },
  over: { marginBottom: 6 },
  disabled: { opacity: 0.4 },
});
