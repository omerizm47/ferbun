import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Switch, Text, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FONT_SIZE, RADIUS, SPACING, ThemeColors, TYPOGRAPHY } from '../../theme';
import { useColors } from '../../theme/ThemeProvider';
import { haptics } from '../../utils/haptics';
import UpperText from '../ui/UpperText';

// The parts every section of Profile is built from: a titled section, a card
// whose rows are split by hairlines, and the rows themselves.

/** Text so large that things set side by side no longer fit a phone, and go below each other. */
export const useLargeText = (): boolean => useWindowDimensions().fontScale >= 1.4;

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const s = useStyles();
  return (
    <View style={s.section}>
      <UpperText style={s.sectionTitle} accessibilityRole="header">{title}</UpperText>
      {children}
    </View>
  );
}

export function Card({ children }: { children: React.ReactNode }) {
  const s = useStyles();
  return (
    <View style={s.card}>
      {React.Children.toArray(children).map((child, i) => (
        <View key={i} style={i > 0 && s.split}>{child}</View>
      ))}
    </View>
  );
}

/** A setting with its choices under its name. */
export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  const s = useStyles();
  return (
    <View style={s.field}>
      <UpperText style={s.fieldLabel}>{label}</UpperText>
      {children}
    </View>
  );
}

export interface Option<T> {
  value: T;
  label: string;
  /** The same thing in the taught language, on the line above. */
  taught?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  /** A short remark under the label, such as "Beta". */
  tag?: string;
  accessibilityLabel: string;
}

/**
 * Pick one of a few. `wrap` is for short values such as numbers: they keep their
 * own width and run on to a second row when there is no room.
 */
export function Options<T extends string | number>({ options, value, onChange, wrap = false }: {
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
  wrap?: boolean;
}) {
  const c = useColors();
  const s = useStyles();
  const stacked = useLargeText() && !wrap;
  return (
    <View style={[s.options, wrap && s.optionsWrap, stacked && s.optionsStacked]}>
      {options.map((o) => {
        const active = o.value === value;
        const on = active && s.optionTextActive;
        return (
          <Pressable
            key={o.value}
            onPress={() => {
              haptics.selection();
              if (!active) onChange(o.value);
            }}
            style={({ pressed }) => [s.option, !wrap && !stacked && s.optionEqual, wrap && s.optionShort, active && s.optionActive, pressed && s.pressed]}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            accessibilityLabel={o.tag ? `${o.accessibilityLabel}, ${o.tag}` : o.accessibilityLabel}
          >
            {o.icon && <Ionicons name={o.icon} size={18} color={active ? c.onAccent : c.gray[500]} />}
            {o.taught ? <Text style={[s.optionLabel, on]}>{o.taught}</Text> : null}
            <Text style={[o.taught ? s.optionGloss : s.optionLabel, on]}>{o.label}</Text>
            {o.tag && <UpperText style={[s.optionTag, on]}>{o.tag}</UpperText>}
          </Pressable>
        );
      })}
    </View>
  );
}

/** The whole row switches, not only the small control at its end. */
export function SwitchRow({ title, sub, value, onChange }: {
  title: string;
  sub?: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  const c = useColors();
  const s = useStyles();
  return (
    <Pressable
      onPress={() => {
        // First the change, so the vibration switch is felt when it goes on and not when it goes off.
        onChange(!value);
        haptics.selection();
      }}
      style={({ pressed }) => [s.row, pressed && s.pressed]}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={sub ? `${title}. ${sub}` : title}
    >
      <View style={s.rowText}>
        <Text style={s.rowTitle}>{title}</Text>
        {sub ? <Text style={s.rowSub}>{sub}</Text> : null}
      </View>
      <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Switch
          value={value}
          trackColor={{ false: c.gray[200], true: c.fire[400] }}
          thumbColor={value ? c.fire[600] : c.white}
          ios_backgroundColor={c.gray[200]}
        />
      </View>
    </Pressable>
  );
}

/** A row that opens or does something. `expanded` is for one that shows more below itself. */
export function LinkRow({ icon, title, sub, onPress, role = 'button', expanded, danger = false }: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  sub?: string;
  onPress: () => void;
  role?: 'button' | 'link';
  expanded?: boolean;
  danger?: boolean;
}) {
  const c = useColors();
  const s = useStyles();
  const trailing = role === 'link' ? 'open-outline' : expanded === undefined ? 'chevron-forward' : expanded ? 'chevron-up' : 'chevron-down';
  return (
    <Pressable
      onPress={() => {
        haptics.selection();
        onPress();
      }}
      style={({ pressed }) => [s.row, pressed && s.pressed]}
      accessibilityRole={role}
      accessibilityState={expanded === undefined ? undefined : { expanded }}
      accessibilityLabel={sub ? `${title}. ${sub}` : title}
    >
      <Ionicons name={icon} size={20} color={danger ? c.error : c.fireText} style={s.rowIcon} />
      <View style={s.rowText}>
        <Text style={[s.rowTitle, danger && s.rowTitleDanger]}>{title}</Text>
        {sub ? <Text style={s.rowSub}>{sub}</Text> : null}
      </View>
      {!danger && <Ionicons name={trailing} size={18} color={c.gray[400]} />}
    </Pressable>
  );
}

function useStyles() {
  const c = useColors();
  return useMemo(() => makeStyles(c), [c]);
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  section: { paddingHorizontal: SPACING.lg, marginTop: SPACING.lg },
  sectionTitle: { ...TYPOGRAPHY.section, fontSize: FONT_SIZE.xs, color: c.gray[500], marginBottom: SPACING.sm },

  card: { backgroundColor: c.white, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: c.gray[100], paddingHorizontal: SPACING.md },
  split: { borderTopWidth: 1, borderTopColor: c.gray[100] },

  field: { paddingVertical: SPACING.md },
  fieldLabel: { ...TYPOGRAPHY.section, fontSize: FONT_SIZE.xs, color: c.gray[500], marginBottom: SPACING.sm },

  options: { flexDirection: 'row', gap: SPACING.xs },
  optionsWrap: { flexWrap: 'wrap', gap: SPACING.sm },
  optionsStacked: { flexDirection: 'column' },
  option: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.xs,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: c.gray[200],
    backgroundColor: c.gray[50],
  },
  optionEqual: { flex: 1 },
  optionShort: { flexGrow: 1, minWidth: 48, paddingHorizontal: 10 },
  optionActive: { backgroundColor: c.fireSolid, borderColor: c.fireSolid },
  optionLabel: { fontSize: FONT_SIZE.sm, fontWeight: '800', color: c.midnight[800], textAlign: 'center' },
  optionGloss: { fontSize: FONT_SIZE.xs, fontWeight: '600', color: c.gray[500], textAlign: 'center' },
  optionTag: { fontSize: 11, fontWeight: '700', letterSpacing: 0.6, color: c.gray[500], textAlign: 'center' },
  optionTextActive: { color: c.onAccent },

  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', paddingVertical: SPACING.sm, gap: SPACING.md },
  rowIcon: { width: 24, textAlign: 'center' },
  rowText: { flex: 1 },
  rowTitle: { fontSize: FONT_SIZE.sm, fontWeight: '700', color: c.midnight[800] },
  rowTitleDanger: { color: c.error },
  rowSub: { fontSize: FONT_SIZE.xs, lineHeight: 17, color: c.gray[500], marginTop: 2 },
  pressed: { opacity: 0.7 },
});
