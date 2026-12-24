import { StyleSheet } from 'react-native';
import { GUTTER, MAX_WIDTH } from '../../theme';

/** Shared page frame, so every kind of question starts at the same height. */
export const page = StyleSheet.create({
  scroll: { paddingHorizontal: GUTTER, paddingTop: 18, paddingBottom: 24, gap: 10, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
});
