import React from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { interpolate, runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { PanGestureHandler, State } from 'react-native-gesture-handler';
import SwipeDye, { PULL } from './SwipeDye';

interface Props {
  width: number;
  children: React.ReactNode;
  /** The next card. It lies underneath and shows only once this one is pulled aside. */
  under?: React.ReactNode;
  /** What the dye says when the card is pulled to the right, and to the left. */
  right: string;
  left: string;
  /** Asked once a swipe has gone far enough. False when the card already has its answer. */
  claim: () => boolean;
  /** The swipe is over. `gone` is false when the card was stopped on its way out, which answers nothing. */
  onSwiped: (toRight: boolean, gone: boolean) => void;
}

/**
 * A card that is answered by pulling it aside. Each one owns its motion, so give
 * it a key: the next card then starts at rest, and the one just answered can
 * never swing back into view.
 */
export default function SwipeCard({ width, children, under, right, left, claim, onSwiped }: Props) {
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const held = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { translateY: y.value }, { rotate: `${interpolate(x.value, [-200, 200], [-6, 6])}deg` }],
  }));
  const beneath = useAnimatedStyle(() => ({ opacity: x.value === 0 ? 0 : 1 }));

  const settle = () => {
    x.value = withSpring(0, { damping: 20, stiffness: 200 });
    y.value = withSpring(0, { damping: 20, stiffness: 200 });
  };
  const onGestureEvent = (e: { nativeEvent: { translationX: number; translationY: number } }) => {
    x.value = e.nativeEvent.translationX;
    y.value = e.nativeEvent.translationY * 0.35;
  };
  const onHandlerStateChange = (e: { nativeEvent: { state: number; translationX: number } }) => {
    const { state, translationX } = e.nativeEvent;
    if (state === State.CANCELLED || state === State.FAILED) { settle(); return; }
    if (state !== State.END) return;
    const toRight = translationX > PULL;
    if ((!toRight && translationX >= -PULL) || !claim()) { settle(); return; }
    x.value = withTiming(toRight ? width * 1.4 : -width * 1.4, { duration: 190 }, (finished) => { runOnJS(onSwiped)(toRight, !!finished); });
  };

  return (
    <View style={[s.table, { width }]}>
      {under ? <Animated.View style={[StyleSheet.absoluteFill, beneath]} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>{under}</Animated.View> : null}
      <PanGestureHandler onGestureEvent={onGestureEvent} onHandlerStateChange={onHandlerStateChange} activeOffsetX={[-15, 15]}>
        <Animated.View style={[StyleSheet.absoluteFill, held]}>
          {children}
          {/* Only the dye is cut off at the edge: a card turning over needs room beyond it. */}
          <View style={s.dyes} pointerEvents="none">
            <SwipeDye x={x} toward="right" label={right} width={width} />
            <SwipeDye x={x} toward="left" label={left} width={width} />
          </View>
        </Animated.View>
      </PanGestureHandler>
    </View>
  );
}

const s = StyleSheet.create({
  table: { flex: 1 },
  dyes: { ...StyleSheet.absoluteFillObject, overflow: 'hidden' },
});
