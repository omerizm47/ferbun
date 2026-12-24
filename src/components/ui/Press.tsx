import React from 'react';
import { Pressable, PressableProps, StyleProp, ViewStyle } from 'react-native';
import { haptics } from '../../utils/haptics';

interface Props extends Omit<PressableProps, 'style' | 'children'> {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /** What the finger feels. Defaults to the light tick of a selection. */
  feel?: 'selection' | 'medium' | 'none';
}

/** Everything tappable. It gives way under the finger, like pressing on cloth. */
export default function Press({ children, style, feel = 'selection', onPress, accessibilityRole = 'button', ...rest }: Props) {
  const state = rest.accessibilityState;
  return (
    <Pressable
      {...rest}
      accessibilityRole={accessibilityRole}
      // The browser build only listens to the aria names; phones take either.
      aria-checked={state?.checked}
      aria-selected={state?.selected}
      onPress={onPress && ((e) => { if (feel !== 'none') haptics[feel](); onPress(e); })}
      // Fades as one piece; otherwise Android shows where the parts of a button overlap.
      needsOffscreenAlphaCompositing
      style={({ pressed }) => [style, pressed && !rest.disabled && PRESSED]}
    >
      {children}
    </Pressable>
  );
}

const PRESSED: ViewStyle = { opacity: 0.82, transform: [{ translateY: 2 }] };
