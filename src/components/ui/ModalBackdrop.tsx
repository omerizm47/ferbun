import React from 'react';
import { Pressable, StyleSheet } from 'react-native';

/**
 * The "tap outside to close" layer of a pop-up, drawn behind the card as its
 * sibling. Never wrap the card in a Pressable instead: iOS then hands VoiceOver
 * the whole dialog as a single element and no button inside it can be reached.
 *
 *   <Modal visible={open} transparent onRequestClose={close}>
 *     <View style={s.overlay}>
 *       <ModalBackdrop onPress={close} />
 *       <View style={s.card} accessibilityViewIsModal onAccessibilityEscape={close}>…</View>
 *     </View>
 *   </Modal>
 *
 * The layer itself is hidden from screen readers, so the card needs a button of
 * its own that closes it.
 */
export default function ModalBackdrop({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      style={StyleSheet.absoluteFill}
      onPress={onPress}
      accessible={false}
      focusable={false}
      importantForAccessibility="no-hide-descendants"
    />
  );
}
