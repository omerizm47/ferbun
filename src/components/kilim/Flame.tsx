import React from 'react';
import Svg, { Path } from 'react-native-svg';
import { DYE } from '../../theme';
import { useColors } from '../../theme/themeContext';

/** The streak's fire. Unlit, it is only an outline of ash. */
export default function Flame({ size = 26, lit = true }: { size?: number; lit?: boolean }) {
  const c = useColors();
  return (
    <Svg width={(size * 20) / 26} height={size} viewBox="0 0 20 26">
      <Path d="M10 0L18 10V18L10 26L2 18V12L6 8L8 11Z" fill={lit ? c.count : c.cartoon} />
      <Path d="M10 12L14 17L10 22L6 17Z" fill={lit ? DYE.sun : c.wall} />
    </Svg>
  );
}
