import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SPACING, RADIUS, FONT_SIZE, SHADOWS, ThemeColors } from '../../theme';
import { useColors } from '../../theme/ThemeProvider';
import { useLang } from '../../i18n/LanguageProvider';
import { UiStrings } from '../../i18n/types';
import { unitTitle } from '../../i18n/content';
import type { Lang } from '../../i18n/types';
import type { Unit } from '../../data/types';
import { haptics } from '../../utils/haptics';
import { toIconName } from '../../utils/icons';
import MotifTile from '../ui/MotifTile';
import PressableScale from '../ui/PressableScale';

interface Props {
  unit: Unit;
  accent: string;
  /** Lessons finished in it. */
  done: number;
  /** Every lesson in it is finished or skipped. */
  passed: boolean;
  /** Added to the course after the learner had gone past it. */
  added: boolean;
  /** While the unit is locked, the one to finish first. */
  lock?: Unit;
  onPress: () => void;
}

/** What opens a locked unit, as a sentence. */
export function lockText(lock: Unit, t: UiStrings, lang: Lang): string {
  return t.home.opensAfterUnit(unitTitle(lock, lang));
}

/** Where a unit stands, in words, so that neither the icon nor its colour has to say it alone. */
function stateText({ unit, done, passed, added, lock }: Omit<Props, 'accent' | 'onPress'>, t: UiStrings): string {
  const total = unit.lessons.length;
  if (lock) return t.home.unitLocked;
  if (done === total) return t.home.unitDone;
  if (done > 0) return t.home.unitProgress(done, total);
  if (passed) return t.home.unitSkipped;
  return added ? t.home.unitAdded(t.home.unitLessons(total)) : t.home.unitLessons(total);
}

/** A unit in the course list. A locked one answers a tap too: whoever opens this card says what opens it. */
export default function UnitCard({ unit, accent, done, passed, added, lock, onPress }: Props) {
  const c = useColors();
  const { t, lang } = useLang();
  const s = useMemo(() => makeStyles(c), [c]);
  const total = unit.lessons.length;
  const complete = done === total && !lock;
  const state = stateText({ unit, done, passed, added, lock }, t);

  return (
    <PressableScale
      style={[s.card, lock && s.locked]}
      onPress={() => { haptics.selection(); onPress(); }}
      accessibilityLabel={[`${unit.titleKu}, ${unitTitle(unit, lang)}`, state, lock && lockText(lock, t, lang)].filter(Boolean).join('. ')}
    >
      {lock ? (
        <View style={s.lockTile}>
          <Ionicons name="lock-closed" size={18} color={c.lockedText} />
        </View>
      ) : (
        <MotifTile icon={toIconName(unit.icon)} color={complete ? c.kurdish[500] : accent} size={44} />
      )}
      <View style={s.info}>
        <Text style={[s.ku, lock && s.lockedText]}>{unit.titleKu}</Text>
        <Text style={[s.en, lock && s.lockedText]}>{unitTitle(unit, lang)}</Text>
        <Text style={[s.state, lock ? s.lockedText : complete ? s.stateDone : added ? s.stateAdded : null]}>{state}</Text>
        {done > 0 && !complete && !lock && (
          <View style={s.barBg}>
            <View style={[s.barFill, { width: `${(done / total) * 100}%`, backgroundColor: accent }]} />
          </View>
        )}
      </View>
      {complete ? <Ionicons name="checkmark-circle" size={26} color={c.success} /> : null}
    </PressableScale>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, backgroundColor: c.white, borderRadius: RADIUS.lg, padding: 10, marginBottom: SPACING.sm, borderWidth: 1, borderColor: c.gray[100], ...SHADOWS.sm },
  locked: { backgroundColor: c.lockedBg, borderColor: c.gray[200], elevation: 0, shadowOpacity: 0 },
  lockTile: { width: 44, height: 44, borderRadius: 14, borderWidth: 1, borderColor: c.gray[200], justifyContent: 'center', alignItems: 'center' },
  info: { flex: 1 },
  ku: { fontSize: FONT_SIZE.md, fontWeight: '800', color: c.midnight[800], letterSpacing: -0.2 },
  en: { fontSize: FONT_SIZE.sm, color: c.gray[500], marginTop: 1 },
  state: { fontSize: FONT_SIZE.xs, fontWeight: '700', color: c.gray[500], marginTop: 3 },
  stateDone: { color: c.successText },
  stateAdded: { color: c.fireText },
  lockedText: { color: c.lockedText },
  barBg: { height: 4, backgroundColor: c.gray[200], borderRadius: RADIUS.full, overflow: 'hidden', marginTop: 6 },
  barFill: { height: '100%', borderRadius: RADIUS.full },
});
