import React from 'react';
import { Text, StyleSheet, ViewStyle, TextStyle, StyleProp, Pressable } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { SPACING, RADIUS, FONT_SIZE, SHADOWS } from '../../theme';
import { useColors } from '../../theme/ThemeProvider';
import { legibleOn, solidPair } from '../../theme/contrast';
import { haptics } from '../../utils/haptics';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type Variant = 'primary' | 'secondary' | 'ghost';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: Variant;
  icon?: keyof typeof Ionicons.glyphMap;
  iconPosition?: 'left' | 'right';
  disabled?: boolean;
  fullWidth?: boolean;
  /** Fill of a primary button, text of a ghost one. The label colour follows from it. */
  color?: string;
  style?: StyleProp<ViewStyle>;
  /**
   * Haptic feedback on press. Defaults to true. Turn it off when `onPress`
   * gives its own, so one tap never vibrates twice.
   */
  haptic?: boolean;
  /** Spoken instead of `label`, when the label alone does not say enough. */
  accessibilityLabel?: string;
  accessibilityHint?: string;
}

export default function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  iconPosition = 'left',
  disabled = false,
  fullWidth = true,
  color,
  style,
  haptic = true,
  accessibilityLabel,
  accessibilityHint,
}: ButtonProps) {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const c = useColors();

  const solid = color ? solidPair(color) : { fill: c.fireSolid, on: c.onAccent };
  const isPrimary = variant === 'primary';
  const isSecondary = variant === 'secondary';

  const containerStyle: ViewStyle = {
    backgroundColor: isPrimary ? solid.fill : isSecondary ? c.white : 'transparent',
    borderWidth: isSecondary ? 2 : 0,
    borderColor: isSecondary ? c.gray[200] : 'transparent',
  };

  const ghostText = color ? legibleOn(color, c.cream[50]) : c.fireText;
  const textColor = isPrimary ? solid.on : isSecondary ? c.midnight[800] : ghostText;

  const handlePress = () => {
    if (disabled) return;
    if (haptic) haptics.medium();
    onPress();
  };

  return (
    <AnimatedPressable
      onPressIn={() => { scale.value = withTiming(0.96, { duration: 90 }); }}
      onPressOut={() => { scale.value = withTiming(1, { duration: 140 }); }}
      onPress={handlePress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      style={[
        styles.base,
        containerStyle,
        isPrimary && SHADOWS.md,
        fullWidth && styles.fullWidth,
        disabled && styles.disabled,
        animatedStyle,
        style,
      ]}
    >
      {icon && iconPosition === 'left' && (
        <Ionicons name={icon} size={20} color={textColor} style={styles.iconLeft} />
      )}
      <Text style={[styles.label, { color: textColor } as TextStyle]} maxFontSizeMultiplier={2}>{label}</Text>
      {icon && iconPosition === 'right' && (
        <Ionicons name={icon} size={20} color={textColor} style={styles.iconRight} />
      )}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 15,
    paddingHorizontal: SPACING.lg,
    borderRadius: RADIUS.lg,
  },
  fullWidth: { alignSelf: 'stretch' },
  disabled: { opacity: 0.5 },
  label: { fontSize: FONT_SIZE.md, fontWeight: '700', letterSpacing: 0.2, flexShrink: 1, textAlign: 'center' },
  iconLeft: { marginRight: SPACING.sm },
  iconRight: { marginLeft: SPACING.sm },
});
