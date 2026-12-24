import React from 'react';
import Svg, { Path } from 'react-native-svg';

/** Drawn for the app with the kilim's own rule: straight strokes, turned only at 45 and 90 degrees. */
const LINES = {
  back: 'M20 12H5M11.5 5L4.5 12L11.5 19',
  next: 'M4 12H19M12.5 5L19.5 12L12.5 19',
  close: 'M5.5 5.5L18.5 18.5M18.5 5.5L5.5 18.5',
  check: 'M4 12.5L9.5 18L20.5 7',
  chevron: 'M9 5L16 12L9 19',
  search: 'M10.5 3.5L17.5 10.5L10.5 17.5L3.5 10.5ZM14 14L20.5 20.5',
  settings: 'M9.4 5.2H14.6L18.8 9.4V14.6L14.6 18.8H9.4L5.2 14.6V9.4ZM12 9L15 12L12 15L9 12ZM12 1.8V5.2M12 18.8V22.2M1.8 12H5.2M18.8 12H22.2M4.8 4.8L7.3 7.3M16.7 16.7L19.2 19.2M19.2 4.8L16.7 7.3M7.3 16.7L4.8 19.2',
  lock: 'M5.5 11H18.5V20.5H5.5ZM8.5 11V7L11 4.5H13L15.5 7V11',
  pencil: 'M4.5 19.5L5.5 14.5L15.5 4.5L19.5 8.5L9.5 18.5ZM13 7L17 11',
  again: 'M19.5 13V16L15.5 20H8.5L4.5 16V9L8.5 5H18M14.5 1.5L18 5L14.5 8.5',
  undo: 'M9 3.5L4 8.5L9 13.5M4 8.5H15.5L19.5 12.5V16L15.5 20H9',
  swap: 'M4 8.5H19.5L15.5 4.5M20 15.5H4.5L8.5 19.5',
  glosses: 'M3 6H21M6 11H18M3 16H21M6 21H18',
  open: 'M10 5H5V19H19V14M14 4H20V10M20 4L11.5 12.5',
  listen: 'M3 9.5H7L12 4.5V19.5L7 14.5H3ZM15 8.5L16.8 10.3V13.7L15 15.5M18 5.5L20.8 8.3V15.7L18 18.5',
} as const;

export type IconName = keyof typeof LINES;

export default function Icon({ name, color, size = 24, weight = 2.4 }: { name: IconName; color: string; size?: number; weight?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={LINES[name]} stroke={color} strokeWidth={weight} fill="none" strokeMiterlimit={8} />
    </Svg>
  );
}
