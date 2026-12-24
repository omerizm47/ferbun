import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useColors } from '../../theme/themeContext';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useT } from '../../i18n/LanguageProvider';
import Press from './Press';
import Txt from './Txt';

const TRAVEL = 22;

/** On and off, told the way the loom tells it: a dyed medallion, or only its outline. And in words. */
export default function Toggle({ label, sub, value, onChange }: { label: string; sub?: string; value: boolean; onChange: (value: boolean) => void }) {
  const c = useColors();
  const t = useT();
  const still = useReducedMotion();
  const at = useSharedValue(value ? 1 : 0);
  useEffect(() => {
    const to = value ? 1 : 0;
    at.value = still ? to : withTiming(to, { duration: 160 });
  }, [value, still, at]);
  const eye = useAnimatedStyle(() => ({ transform: [{ translateX: at.value * TRAVEL }] }));

  return (
    <Press onPress={() => onChange(!value)} style={s.row} accessibilityRole="switch" accessibilityState={{ checked: value }} accessibilityLabel={label} accessibilityHint={sub}>
      <View style={s.words}>
        <Txt v="strong">{label}</Txt>
        {sub ? <Txt v="small" color={c.ink2}>{sub}</Txt> : null}
      </View>
      <Txt v="small" color={c.ink2}>{value ? t.common.on : t.common.off}</Txt>
      <View style={s.track}>
        <Svg width={62} height={34} viewBox="0 0 62 34" style={StyleSheet.absoluteFill}>
          <Path d="M1.2 17L12.5 1H49.5L60.8 17L49.5 33H12.5Z" fill={value ? c.block : 'none'} stroke={value ? c.count : c.ink2} strokeWidth={2} />
        </Svg>
        <Animated.View style={[s.eye, eye]}>
          <Svg width={20} height={20} viewBox="0 0 20 20"><Path d="M10 0L20 10L10 20L0 10Z" fill={value ? c.count : c.ink2} /></Svg>
        </Animated.View>
      </View>
    </Press>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 8 },
  words: { flex: 1 },
  track: { width: 62, height: 34 },
  eye: { position: 'absolute', left: 10, top: 7 },
});
