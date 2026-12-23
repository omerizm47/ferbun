import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { SPACING, RADIUS, ThemeColors } from '../../theme';
import { useColors } from '../../theme/ThemeProvider';
import { haptics } from '../../utils/haptics';
import { useT } from '../../i18n/LanguageProvider';

/**
 * A thin horizontal strip of Kurdish special-character buttons shown above
 * the keyboard when a typed-answer exercise is focused.
 *
 * Characters included:
 *   ê î û  — vowels absent from standard Latin keyboards (most needed)
 *   ş ç    — on Turkish keyboards but included for EN-keyboard users
 *   x q    — Kurdish-specific consonants absent from standard layouts
 *   Ê Î Û  — capitalised variants for sentence-initial answers
 *
 * Tapping a button calls `onInsert(char)` — the parent exercise owns the
 * input state and appends the character.
 */

const CHARS_LOWER = ['ê', 'î', 'û', 'ş', 'ç', 'x', 'q'];
const CHARS_UPPER = ['Ê', 'Î', 'Û', 'Ş', 'Ç', 'X', 'Q'];

const GAP = 4;
// The keys split the gap between them, so a near miss still hits the nearest one.
const KEY_SLOP = { left: GAP / 2, right: GAP / 2, top: 2, bottom: 2 };

interface Props {
  onInsert: (char: string) => void;
  showUppercase?: boolean;
  onToggleCase?: () => void;
}

export default function KurdishKeyboardRow({ onInsert, showUppercase = false, onToggleCase }: Props) {
  const c = useColors();
  const t = useT();
  const styles = useMemo(() => makeStyles(c), [c]);

  const chars = showUppercase ? CHARS_UPPER : CHARS_LOWER;

  return (
    <View style={styles.row}>
      {chars.map((char) => (
        <TouchableOpacity
          key={char}
          style={styles.btn}
          hitSlop={KEY_SLOP}
          onPress={() => {
            haptics.light();
            onInsert(char);
          }}
          activeOpacity={0.65}
          accessibilityRole="button"
          accessibilityLabel={t.exercises.insertLetterA11y(char)}
        >
          <Text style={styles.char} maxFontSizeMultiplier={1.5}>{char}</Text>
        </TouchableOpacity>
      ))}
      {onToggleCase && (
        <TouchableOpacity
          style={[styles.btn, styles.toggleBtn]}
          hitSlop={KEY_SLOP}
          onPress={() => {
            haptics.selection();
            onToggleCase();
          }}
          activeOpacity={0.65}
          accessibilityRole="button"
          accessibilityLabel={showUppercase ? t.exercises.lowercaseA11y : t.exercises.uppercaseA11y}
        >
          <Text style={[styles.char, styles.toggleChar]} maxFontSizeMultiplier={1.3}>
            {showUppercase ? 'a⇧' : 'A⇧'}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    // The keys share the full width, and the row reaches past the exercise's own
    // side padding, so each stays close to a fingertip wide on a small phone.
    row: {
      flexDirection: 'row',
      gap: GAP,
      marginTop: SPACING.sm,
      marginHorizontal: -SPACING.md,
      paddingVertical: SPACING.xs,
      borderTopWidth: 1,
      borderTopColor: c.gray[100],
    },
    btn: {
      flex: 1,
      minHeight: 46,
      borderRadius: RADIUS.md,
      backgroundColor: c.white,
      justifyContent: 'center',
      alignItems: 'center',
      borderWidth: 1,
      borderColor: c.gray[200],
      shadowColor: c.black,
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 1.5,
      elevation: 1,
    },
    char: {
      fontSize: 19,
      fontWeight: '700',
      color: c.fireText,
    },
    toggleBtn: {
      backgroundColor: c.gray[50],
      borderColor: c.gray[300],
    },
    toggleChar: {
      color: c.gray[500],
      fontSize: 14,
    },
  });
