import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SPACING, RADIUS, FONT_SIZE, SHADOWS, TYPOGRAPHY, ThemeColors } from '../../theme';
import { useColors } from '../../theme/ThemeProvider';
import { useT } from '../../i18n/LanguageProvider';
import { haptics } from '../../utils/haptics';
import MotifTile from '../ui/MotifTile';
import PressableScale from '../ui/PressableScale';

/** Something to do from here. */
export interface NextStep {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  sub?: string;
  onPress: () => void;
}

interface Props {
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  /** Uppercase in its bridge half. */
  kicker: string;
  /** Taught title. */
  title?: string;
  sub: string;
  steps?: NextStep[];
}

/** Stands where the next lesson would be when there is none, and lists what else there is. */
export default function NothingNextCard({ icon, color, kicker, title, sub, steps = [] }: Props) {
  const c = useColors();
  const t = useT();
  const s = useMemo(() => makeStyles(c), [c]);
  return (
    <View style={s.card}>
      <View style={s.top}>
        <MotifTile icon={icon} color={color} size={52} />
        <View style={s.info}>
          <Text style={s.kicker}>{kicker.toUpperCase()}</Text>
          {title ? <Text style={s.title}>{title}</Text> : null}
          <Text style={s.sub}>{sub}</Text>
        </View>
      </View>
      {steps.length > 0 && (
        <>
          <Text style={s.heading} accessibilityRole="header">{t.home.whatNext}</Text>
          {steps.map((step) => (
            <PressableScale
              key={step.title}
              style={s.step}
              onPress={() => { haptics.selection(); step.onPress(); }}
              accessibilityLabel={[step.title, step.sub].filter(Boolean).join('. ')}
            >
              <Ionicons name={step.icon} size={22} color={c.fireText} />
              <View style={s.info}>
                <Text style={s.stepTitle}>{step.title}</Text>
                {step.sub ? <Text style={s.sub}>{step.sub}</Text> : null}
              </View>
              <Ionicons name="chevron-forward" size={18} color={c.gray[400]} />
            </PressableScale>
          ))}
        </>
      )}
    </View>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  card: { backgroundColor: c.white, borderRadius: RADIUS.lg, padding: SPACING.md, marginBottom: SPACING.md, borderWidth: 1, borderColor: c.gray[100], ...SHADOWS.md },
  top: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  info: { flex: 1 },
  kicker: { ...TYPOGRAPHY.kicker, letterSpacing: 1.2, color: c.fireText, marginBottom: 3 },
  title: { fontSize: FONT_SIZE.lg, fontWeight: '800', color: c.midnight[800], letterSpacing: -0.3 },
  sub: { fontSize: FONT_SIZE.sm, color: c.gray[500], marginTop: 1 },
  heading: { fontSize: FONT_SIZE.sm, fontWeight: '800', color: c.midnight[800], marginTop: SPACING.md, marginBottom: SPACING.xs },
  step: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, minHeight: 52, paddingVertical: SPACING.sm, borderTopWidth: 1, borderTopColor: c.gray[100] },
  stepTitle: { fontSize: FONT_SIZE.md, fontWeight: '700', color: c.midnight[800] },
});
