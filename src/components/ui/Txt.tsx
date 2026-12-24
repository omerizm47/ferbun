import React from 'react';
import { StyleSheet, Text, TextProps, TextStyle, useWindowDimensions } from 'react-native';
import { TYPE, TypeName } from '../../theme';
import { useColors } from '../../theme/themeContext';

export interface TxtProps extends TextProps {
  v?: TypeName;
  color?: string;
  center?: boolean;
}

// Display sizes are already large, so they grow less with the system text size.
export const GROWTH: Record<TypeName, number> = { title: 1.15, heading: 1.2, band: 1.25, lead: 1.4, strong: 1.5, body: 1.6, small: 1.6, smallStrong: 1.6, tiny: 1.5 };

/**
 * All text in the app. Picks a font file per weight, so no style may set fontWeight.
 *
 * It follows the system text size itself instead of leaving that to the phone:
 * from version 14, Android grows large letters more than the line they stand in,
 * which cuts the dot off an İ and the roof off an Ê.
 */
export default function Txt({ v = 'body', color, center, style, maxFontSizeMultiplier, ...rest }: TxtProps) {
  const c = useColors();
  const { fontScale } = useWindowDimensions();
  const flat = StyleSheet.flatten<TextStyle>([s.base, TYPE[v], { color: color ?? c.ink }, center && s.center, style]);
  const growth = Math.min(fontScale, maxFontSizeMultiplier ?? GROWTH[v]);
  const scaled = { fontSize: (flat.fontSize ?? TYPE[v].fontSize) * growth, lineHeight: (flat.lineHeight ?? TYPE[v].lineHeight) * growth };
  return <Text {...rest} allowFontScaling={false} style={[flat, scaled]} />;
}

const s = StyleSheet.create({ base: { includeFontPadding: false }, center: { textAlign: 'center' } });
