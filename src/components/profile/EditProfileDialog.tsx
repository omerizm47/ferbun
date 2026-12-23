import React, { useMemo, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FONT_SIZE, RADIUS, SPACING, ThemeColors, TYPOGRAPHY } from '../../theme';
import { useTheme } from '../../theme/ThemeProvider';
import { LARGE_CONTRAST, legibleOn, solidPair } from '../../theme/contrast';
import { useT } from '../../i18n/LanguageProvider';
import { UiStrings } from '../../i18n/types';
import { TaughtChrome, spokenPair } from '../../data/chrome';
import { useChrome } from '../../hooks/useChrome';
import { useProgressStore } from '../../stores/progressStore';
import { haptics } from '../../utils/haptics';
import KurdishAvatar from '../ui/KurdishAvatar';
import UpperText from '../ui/UpperText';
import Dialog from './Dialog';

// Avatar emblems rooted in Kurdish culture & symbolism, drawn as original SVG
// (see KurdishAvatar): the sun (Roj) of the Kurdistan flag, the Newroz fire, the
// mountains, wheat of the plains, the tulip (gul/lale), the eight-point star,
// the heart (dil), and the open book of learning. Ids kept stable for storage.
const AVATAR_ICONS: { icon: string; labelSlot: keyof TaughtChrome; nameKey: keyof UiStrings['profile']['symbolNames'] }[] = [
  { icon: 'sunny', labelSlot: 'avatarSun', nameKey: 'sun' },
  { icon: 'flame', labelSlot: 'avatarFlame', nameKey: 'flame' },
  { icon: 'triangle', labelSlot: 'avatarMountain', nameKey: 'mountain' },
  { icon: 'leaf', labelSlot: 'avatarWheat', nameKey: 'wheat' },
  { icon: 'flower', labelSlot: 'avatarTulip', nameKey: 'tulip' },
  { icon: 'star', labelSlot: 'avatarStar', nameKey: 'star' },
  { icon: 'heart', labelSlot: 'avatarHeart', nameKey: 'heart' },
  { icon: 'book', labelSlot: 'avatarBook', nameKey: 'book' },
];

// Palette drawn from the Kurdistan flag (red, green, yellow/gold), the
// Newroz fire, mountain sky, and earthy kilim tones.
const AVATAR_COLORS: { color: string; nameKey: keyof UiStrings['profile']['colorNames'] }[] = [
  { color: '#E85D00', nameKey: 'newrozFire' },
  { color: '#D62B1F', nameKey: 'flagRed' },
  { color: '#1F8A4C', nameKey: 'flagGreen' },
  { color: '#F5C518', nameKey: 'sunGold' },
  { color: '#3B6EA5', nameKey: 'mountainSky' },
  { color: '#7A3B5E', nameKey: 'twilight' },
  { color: '#9A3B00', nameKey: 'kilimEarth' },
  { color: '#0F766E', nameKey: 'cedar' },
];

/** Name, symbol and colour. Mount it when it opens: it starts from what is saved. */
export default function EditProfileDialog({ onClose }: { onClose: () => void }) {
  const { colors: c, scheme } = useTheme();
  const t = useT();
  const chrome = useChrome();
  const s = useMemo(() => makeStyles(c), [c]);
  const { displayName, setDisplayName, avatarIcon, avatarColor, setAvatar } = useProgressStore();
  const [name, setName] = useState(displayName);
  const [icon, setIcon] = useState(avatarIcon);
  const [color, setColor] = useState(avatarColor);
  const drawing = legibleOn(color, c.white, LARGE_CONTRAST);

  const save = () => {
    setDisplayName(name.trim());
    setAvatar(icon, color);
    haptics.success();
    onClose();
  };

  return (
    <Dialog
      visible
      onClose={onClose}
      // The first tap outside only hides the keyboard; it never throws away the edit.
      onTapOutside={() => (Keyboard.isVisible() ? Keyboard.dismiss() : onClose())}
      confirmLabel={t.common.save}
      onConfirm={save}
      confirmColors={solidPair(color)}
    >
      <View style={s.preview}>
        <View style={[s.previewAvatar, { backgroundColor: color + '22', borderColor: color }]}>
          <KurdishAvatar id={icon} color={drawing} size={30} />
        </View>
        <View style={s.previewText}>
          <Text style={s.title} accessibilityRole="header">{t.profile.editTitle}</Text>
          <Text style={s.sub}>{t.profile.editSub}</Text>
        </View>
      </View>

      <TextInput
        style={s.input}
        value={name}
        onChangeText={setName}
        placeholder={t.profile.namePlaceholder}
        placeholderTextColor={c.gray[400]}
        accessibilityLabel={t.profile.namePlaceholder}
        selectionColor={c.fire[500]}
        cursorColor={c.fire[500]}
        keyboardAppearance={scheme === 'dark' ? 'dark' : 'light'}
        maxLength={24}
        returnKeyType="done"
        onSubmitEditing={save}
      />

      <UpperText style={s.label}>{t.profile.symbol}</UpperText>
      <View style={s.grid}>
        {AVATAR_ICONS.map((o) => {
          const selected = icon === o.icon;
          return (
            <Pressable
              key={o.icon}
              onPress={() => { setIcon(o.icon); haptics.selection(); }}
              style={[s.symbol, selected && { borderColor: drawing, backgroundColor: color + '14' }]}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={spokenPair(chrome[o.labelSlot], t.profile.symbolNames[o.nameKey])}
            >
              <KurdishAvatar id={o.icon} color={selected ? drawing : c.gray[500]} size={24} />
              {selected && (
                <View style={[s.tick, { backgroundColor: solidPair(color).fill }]}>
                  <Ionicons name="checkmark" size={12} color={solidPair(color).on} />
                </View>
              )}
            </Pressable>
          );
        })}
      </View>

      <UpperText style={s.label}>{t.profile.color}</UpperText>
      <View style={s.grid}>
        {AVATAR_COLORS.map((o) => {
          const selected = color === o.color;
          return (
            <Pressable
              key={o.color}
              onPress={() => { setColor(o.color); haptics.selection(); }}
              style={[s.color, { backgroundColor: o.color }, selected && s.colorSelected]}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={t.profile.colorA11y(t.profile.colorNames[o.nameKey])}
            >
              {selected && <Ionicons name="checkmark" size={20} color={solidPair(o.color).on} />}
            </Pressable>
          );
        })}
      </View>
    </Dialog>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  preview: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, marginBottom: SPACING.md },
  previewAvatar: { width: 56, height: 56, borderRadius: 28, borderWidth: 2, justifyContent: 'center', alignItems: 'center' },
  previewText: { flex: 1 },
  title: { fontSize: FONT_SIZE.lg, fontWeight: '800', color: c.midnight[800] },
  sub: { fontSize: FONT_SIZE.xs, color: c.gray[500], marginTop: 2 },
  input: { borderWidth: 2, borderColor: c.gray[200], borderRadius: RADIUS.md, padding: SPACING.md, fontSize: FONT_SIZE.lg, color: c.midnight[800], backgroundColor: c.cream[50] },
  label: { ...TYPOGRAPHY.section, fontSize: FONT_SIZE.xs, color: c.gray[500], marginTop: SPACING.md, marginBottom: SPACING.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  symbol: { width: 48, height: 48, borderRadius: RADIUS.md, borderWidth: 2, borderColor: c.gray[200], backgroundColor: c.white, justifyContent: 'center', alignItems: 'center' },
  tick: { position: 'absolute', right: -5, bottom: -5, width: 18, height: 18, borderRadius: 9, justifyContent: 'center', alignItems: 'center' },
  color: { width: 48, height: 48, borderRadius: 24, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: 'transparent' },
  colorSelected: { borderColor: c.midnight[800] },
});
