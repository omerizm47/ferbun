import React, { useMemo, useRef } from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle, useWindowDimensions } from 'react-native';
import Animated, { interpolate, runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import {
  PanGestureHandler,
  PanGestureHandlerGestureEvent,
  PanGestureHandlerStateChangeEvent,
  State,
} from 'react-native-gesture-handler';
import { Ionicons } from '@expo/vector-icons';
import { RADIUS, FONT_SIZE, ThemeColors } from '../../theme';
import { useColors } from '../../theme/ThemeProvider';
import { useReducedMotion } from '../../hooks/useReducedMotion';

/** A drag this far is an answer, and so is a shorter one that was flicked. */
const SWIPE_DISTANCE = 120;
const FLICK_DISTANCE = 40;
const FLICK_VELOCITY = 700;
const SPRING = { damping: 20, stiffness: 200 };

/** Which way a finished drag went, or null when it was too short to mean anything. */
export function swipeDirection(translationX: number, velocityX: number): 'left' | 'right' | null {
  const flicked =
    Math.abs(translationX) > FLICK_DISTANCE &&
    Math.abs(velocityX) > FLICK_VELOCITY &&
    Math.sign(velocityX) === Math.sign(translationX);
  if (Math.abs(translationX) <= SWIPE_DISTANCE && !flicked) return null;
  return translationX > 0 ? 'right' : 'left';
}

interface Props {
  children: React.ReactNode;
  /** Words of the stamps that fade in while the card is dragged. */
  leftLabel: string;
  rightLabel: string;
  /**
   * Asked when a swipe is long enough, before the card leaves. False sends the
   * card back: it may not be answered yet, or a button was quicker.
   */
  claim: () => boolean;
  /** The card has left the screen. */
  onSwiped: (direction: 'left' | 'right') => void;
  style?: StyleProp<ViewStyle>;
}

/**
 * A card that is answered by swiping it off the screen. Give it a new `key` for
 * every card: the next one then starts in the middle. Whatever a swipe does has
 * to be on a button as well, for everyone who cannot swipe.
 */
export default function SwipeCard({ children, leftLabel, rightLabel, claim, onSwiped, style }: Props) {
  const c = useColors();
  const s = useMemo(() => makeStyles(c), [c]);
  const { width } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  // On its way out the card no longer follows the finger: catching it would
  // stop the animation, and with it the answer that has already been claimed.
  const leaving = useRef(false);

  const cardStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: x.value },
      { translateY: y.value },
      { rotate: `${interpolate(x.value, [-200, 200], [-8, 8])}deg` },
    ],
  }));
  const rightStyle = useAnimatedStyle(() => ({ opacity: interpolate(x.value, [0, 80], [0, 1], 'clamp') }));
  const leftStyle = useAnimatedStyle(() => ({ opacity: interpolate(x.value, [-80, 0], [1, 0], 'clamp') }));

  const onDrag = ({ nativeEvent }: PanGestureHandlerGestureEvent) => {
    if (leaving.current) return;
    x.value = nativeEvent.translationX;
    y.value = nativeEvent.translationY;
  };

  const springBack = () => {
    x.value = withSpring(0, SPRING);
    y.value = withSpring(0, SPRING);
  };

  const onDragEnd = ({ nativeEvent }: PanGestureHandlerStateChangeEvent) => {
    if (leaving.current) return;
    const { state, translationX, velocityX } = nativeEvent;
    if (state === State.CANCELLED || state === State.FAILED) springBack();
    if (state !== State.END) return;
    const direction = swipeDirection(translationX, velocityX ?? 0);
    if (!direction || !claim()) {
      springBack();
      return;
    }
    leaving.current = true;
    const away = direction === 'right' ? width * 1.2 : -width * 1.2;
    x.value = withTiming(away, { duration: reducedMotion ? 0 : 220 }, (finished) => {
      if (finished) runOnJS(onSwiped)(direction);
    });
  };

  return (
    <PanGestureHandler
      onGestureEvent={onDrag}
      onHandlerStateChange={onDragEnd}
      // Sideways belongs to the card, up and down to the text scrolling in it.
      activeOffsetX={[-15, 15]}
      failOffsetY={[-20, 20]}
    >
      <Animated.View style={[style, cardStyle]}>
        {children}
        <Animated.View style={[s.stamp, s.right, rightStyle]} pointerEvents="none">
          <Stamp icon="checkmark-circle" label={rightLabel} color={c.successText} />
        </Animated.View>
        <Animated.View style={[s.stamp, s.left, leftStyle]} pointerEvents="none">
          <Stamp icon="close-circle" label={leftLabel} color={c.error} />
        </Animated.View>
      </Animated.View>
    </PanGestureHandler>
  );
}

function Stamp({ icon, label, color }: { icon: 'checkmark-circle' | 'close-circle'; label: string; color: string }) {
  return (
    // The buttons below say the same, so a screen reader is not told twice.
    <View style={styles.stampRow} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Ionicons name={icon} size={20} color={color} />
      <Text style={[styles.stampText, { color }]} maxFontSizeMultiplier={1.5}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  stampRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  stampText: { fontSize: FONT_SIZE.lg, fontWeight: '800', letterSpacing: 1.5 },
});

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  stamp: { position: 'absolute', top: 24, borderWidth: 3, borderRadius: RADIUS.sm, paddingHorizontal: 12, paddingVertical: 6, backgroundColor: c.white },
  right: { left: 24, borderColor: c.success, transform: [{ rotate: '-12deg' }] },
  left: { right: 24, borderColor: c.error, transform: [{ rotate: '12deg' }] },
});
