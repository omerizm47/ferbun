import React from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useColors } from '../../theme/themeContext';
import { lozenge } from '../../kilim/motifs';

/**
 * Progress through a session, one lozenge per answer to give. A right answer
 * fills one; a miss leaves it open, because that question will come round again.
 */
export function Pips({ filled, total, label, color }: { filled: number; total: number; label: string; color?: string }) {
  const c = useColors();
  const w = 26, h = 20;
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max: total, now: filled }} style={{ flex: 1 }}>
      <Svg width="100%" height={h} viewBox={`0 0 ${total * w} ${h}`} preserveAspectRatio="xMidYMid meet">
        {Array.from({ length: total }, (_, i) => (
          <Path
            key={i}
            d={lozenge(i * w + w / 2, h / 2, w / 2 - 1.5, h / 2 - 1.5)}
            fill={i < filled ? color ?? c.rightInk : 'none'}
            stroke={i < filled ? color ?? c.rightInk : c.cartoon}
            strokeWidth={1.8}
          />
        ))}
      </Svg>
    </View>
  );
}

/** The mark beside a choice: dyed when it is the chosen one. */
export function Lozenge({ on, size = 24 }: { on: boolean; size?: number }) {
  const c = useColors();
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={lozenge(12, 12, 10.6)} fill={on ? c.block : 'none'} stroke={on ? c.count : c.ink2} strokeWidth={1.8} />
      {on && <Path d={lozenge(12, 12, 4.4)} fill={c.count} />}
    </Svg>
  );
}
