import React from 'react';
import { StyleSheet, View } from 'react-native';
import { DYE } from '../../theme';
import { useColors } from '../../theme/themeContext';
import type { LoomUnit } from '../../kilim/loom';
import { unitMotif } from '../../kilim/motifs';
import { palette } from '../../kilim/palettes';
import Txt from '../ui/Txt';
import Band, { Fringe, Guard, Warp } from './Band';

const INSET = 8;

/** Bands of bare warp below the last one begun. The rug grows with the learner, instead of hanging there mostly empty. */
const AHEAD = 2;

/** The course so far as one cloth on its rod. The name at the end is only drawn until the last band is woven. */
export default function HangingKilim({ loom, width, signature, label }: { loom: LoomUnit[]; width: number; signature: string; label: string }) {
  const c = useColors();
  const cloth = width - INSET * 2;
  const begun = loom.reduce((n, u, i) => (u.done > 0 ? i + 1 : n), 0);
  const finished = loom.length > 0 && loom.every((u) => u.done === u.lessons.length);
  // The whole name, however long: a letter takes about two thirds of its size.
  const fontSize = Math.min(17, Math.floor((cloth - 12) / (signature.length * 0.66)));
  return (
    <View style={{ width }} accessible accessibilityRole="image" accessibilityLabel={label}>
      <View style={s.rodRow}>
        <View style={[s.knob, { backgroundColor: c.ink }]} />
        <View style={[s.rod, { backgroundColor: c.ink }]} />
        <View style={[s.knob, { backgroundColor: c.ink }]} />
      </View>
      <View style={s.cloth}>
        {loom.slice(0, begun + AHEAD).map((u) => (
          <View key={u.unit.id}>
            <Band motif={unitMotif(u.index)} palette={palette(u.index)} cells={u.lessons.map((l) => l.state)} width={cloth} plain />
            {u.done === u.lessons.length && <Guard width={cloth} height={6} />}
          </View>
        ))}
        <View style={[s.signature, finished && { backgroundColor: DYE.walnut }]}>
          {!finished && <View style={StyleSheet.absoluteFill}><Warp width={cloth} /></View>}
          <Txt v="band" center color={finished ? DYE.saffron : c.cartoon} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1} style={{ fontSize, lineHeight: 22 }}>{signature}</Txt>
        </View>
        <Fringe width={cloth} height={20} woven={finished} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  rodRow: { flexDirection: 'row', alignItems: 'center' },
  rod: { flex: 1, height: 4, marginHorizontal: -3 },
  knob: { width: 10, height: 10, transform: [{ rotate: '45deg' }] },
  cloth: { marginHorizontal: INSET },
  signature: { paddingVertical: 8, paddingHorizontal: 6 },
});
