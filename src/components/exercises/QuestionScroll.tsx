import React, { useEffect, useRef } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';
import { SPACING } from '../../theme';

interface Props {
  children: React.ReactNode;
  /** Set for a question with a text field, so the keyboard takes room from the scroll area. */
  avoidKeyboard?: boolean;
  /** Distance from the window top to this container's parent (header + safe area). */
  keyboardVerticalOffset?: number;
}

/**
 * The scrolling body of one question. At normal text sizes everything fits and
 * nothing moves; with large text, or with the keyboard open on a small phone,
 * the options and buttons that no longer fit can be scrolled to.
 *
 * Reaches SPACING.lg past both edges and pads the content back in, so card
 * shadows are not cut off. Its parent is expected to have that side padding.
 */
export default function QuestionScroll({ children, avoidKeyboard = false, keyboardVerticalOffset = 0 }: Props) {
  const scrollRef = useRef<ScrollView>(null);

  // The field, the letter row and the buttons close the question, so with the
  // keyboard up its end is the part to keep in view.
  useEffect(() => {
    if (!avoidKeyboard) return;
    const sub = Keyboard.addListener('keyboardDidShow', () => scrollRef.current?.scrollToEnd({ animated: true }));
    return () => sub.remove();
  }, [avoidKeyboard]);

  const scroll = (
    <ScrollView
      ref={scrollRef}
      style={styles.scroll}
      contentContainerStyle={styles.content}
      // A tap on a key or button acts at once; a tap on empty space closes the keyboard.
      keyboardShouldPersistTaps="handled"
      alwaysBounceVertical={false}
    >
      {children}
    </ScrollView>
  );
  if (!avoidKeyboard) return scroll;
  return (
    <KeyboardAvoidingView
      style={styles.fill}
      behavior={Platform.select({ ios: 'padding', android: 'height' })}
      keyboardVerticalOffset={keyboardVerticalOffset}
    >
      {scroll}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  scroll: { flex: 1, marginHorizontal: -SPACING.lg },
  content: { flexGrow: 1, paddingHorizontal: SPACING.lg, paddingBottom: SPACING.md },
});
