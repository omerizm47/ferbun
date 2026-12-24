import React from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { GUTTER, MAX_WIDTH, TYPE } from '../../theme';
import { useColors } from '../../theme/themeContext';
import { MotifName } from '../../kilim/motifs';
import { Palette } from '../../kilim/palettes';
import { haptics } from '../../utils/haptics';
import Motif from '../kilim/Motif';
import Btn from './Btn';
import Ku from './Ku';
import Txt, { GROWTH } from './Txt';

const PADDING = 18, GAP = 14, EMBLEM = 84;
/** The most room a cut letter takes, as a share of its size. */
const LETTER = 0.7;

interface Props {
  /** The one woven piece of the page, across the top. */
  art?: React.ReactNode;
  /** A small figure beside the words, when there is no band. Left out where it would break a word of the title in two. */
  emblem?: { name: MotifName; palette: Palette };
  over?: string;
  /** Kurdish, or a number: the one thing here set large. */
  big?: string;
  title: string;
  note?: string;
  /** What the button does, as a verb. */
  action: string;
  onPress: () => void;
}

/**
 * The one thing a page suggests doing. There is never a second one, and its
 * button is the only orange surface on the page, so nobody has to look for where to tap.
 */
export default function NextStep({ art, emblem, over, big, title, note, action, onPress }: Props) {
  const c = useColors();
  const { width, fontScale } = useWindowDimensions();
  const room = Math.min(width, MAX_WIDTH) - (GUTTER + PADDING) * 2 - 3 - GAP - EMBLEM;
  const longest = Math.max(0, ...(big ?? '').split(/\s+/).map((w) => w.length));
  const roomy = longest * LETTER * TYPE.heading.fontSize * Math.min(fontScale, GROWTH.heading) <= room;
  // The whole card answers, for thumbs that land beside the button. Screen readers get the button alone.
  return (
    <Pressable accessible={false} tabIndex={-1} onPress={() => { haptics.medium(); onPress(); }} style={[s.card, { backgroundColor: c.raised, borderColor: c.line }]}>
      {art}
      <View style={s.body}>
        <View style={s.top}>
          <View style={s.words}>
            {over ? <Txt v="small" color={c.ink2} style={s.over}>{over}</Txt> : null}
            {big ? <Ku max="heading">{big}</Ku> : null}
            <Txt v={big ? 'strong' : 'lead'}>{title}</Txt>
          </View>
          {emblem && roomy ? <Motif name={emblem.name} palette={emblem.palette} width={EMBLEM} /> : null}
        </View>
        {note ? <Txt color={c.ink2} style={s.note}>{note}</Txt> : null}
        <Btn label={action} onPress={onPress} style={s.btn} accessibilityLabel={`${action}: ${[big, title].filter(Boolean).join(', ')}`} />
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  card: { borderWidth: 1.5 },
  body: { padding: PADDING },
  top: { flexDirection: 'row', alignItems: 'center', gap: GAP },
  words: { flex: 1 },
  over: { marginBottom: 4 },
  note: { marginTop: 8 },
  btn: { marginTop: 18 },
});
