import { useWindowDimensions } from 'react-native';

/** Screen width, measured in text of the default size, that a row of text and icons needs. */
const ROW_WIDTH = 280;

/**
 * Whether text is too large for this screen to stand next to an icon: long words
 * would be split there. A 320 pt phone gets here with the second larger text size,
 * a 390 pt one with the fourth.
 */
export function useTightText(): boolean {
  const { width, fontScale } = useWindowDimensions();
  return width / fontScale < ROW_WIDTH;
}
