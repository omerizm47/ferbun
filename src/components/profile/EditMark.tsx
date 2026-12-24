import React, { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { DYE, FIELD, FONT } from '../../theme';
import { useTheme } from '../../theme/themeContext';
import { useT } from '../../i18n/LanguageProvider';
import type { UiStrings } from '../../i18n/types';
import { useProgressStore } from '../../stores/progressStore';
import { AVATAR_MOTIF } from '../../kilim/motifs';
import { SIGN_DYES, signDye, signPalette } from '../../kilim/palettes';
import { haptics } from '../../utils/haptics';
import Motif from '../kilim/Motif';
import Btn from '../ui/Btn';
import Press from '../ui/Press';
import Sheet from '../ui/Sheet';
import Txt from '../ui/Txt';

// Ids are stable: they are what older versions already saved on people's phones.
const FIGURES: { id: string; name: keyof UiStrings['profile']['symbolNames'] }[] = [
  { id: 'sunny', name: 'sun' },
  { id: 'flame', name: 'flame' },
  { id: 'triangle', name: 'mountain' },
  { id: 'leaf', name: 'wheat' },
  { id: 'flower', name: 'tulip' },
  { id: 'star', name: 'star' },
  { id: 'heart', name: 'heart' },
  { id: 'book', name: 'book' },
];

/** Name, figure and ground: the mark a weaver signs with. */
export default function EditMark({ onClose }: { onClose: () => void }) {
  const { colors: c, scheme } = useTheme();
  const t = useT();
  const { displayName, avatarIcon, avatarColor, setDisplayName, setAvatar } = useProgressStore();
  const [name, setName] = useState(displayName);
  const [figure, setFigure] = useState(avatarIcon);
  const [dye, setDye] = useState(() => signDye(avatarColor));

  const save = () => {
    setDisplayName(name.trim());
    setAvatar(figure, DYE[dye]);
    haptics.success();
    onClose();
  };

  return (
    <Sheet open onClose={onClose} footer={<Btn label={t.common.save} onPress={save} feel="none" />}>
      <View style={s.top}>
        <Motif name={AVATAR_MOTIF[figure] ?? 'sun'} palette={signPalette(dye)} width={92} />
        <View style={s.fill}>
          <Txt v="lead" accessibilityRole="header">{t.profile.editTitle}</Txt>
          <Txt v="small" color={c.ink2}>{t.profile.editSub}</Txt>
        </View>
      </View>
      <TextInput
        style={[s.input, { color: c.ink, backgroundColor: c.raised, borderColor: c.ink }]}
        value={name}
        onChangeText={setName}
        placeholder={t.setup.namePlaceholder}
        placeholderTextColor={c.ink2}
        selectionColor={c.ink}
        cursorColor={c.ink}
        keyboardAppearance={scheme}
        maxLength={24}
        returnKeyType="done"
        accessibilityLabel={t.setup.namePlaceholder}
        maxFontSizeMultiplier={1.3}
      />
      <Txt v="strong" style={s.label}>{t.profile.figure}</Txt>
      <View style={s.grid}>
        {FIGURES.map((f) => (
          <Press key={f.id} onPress={() => setFigure(f.id)} style={[s.option, { borderColor: figure === f.id ? c.ink : 'transparent' }]} accessibilityLabel={t.profile.symbolNames[f.name]} accessibilityState={{ selected: figure === f.id }}>
            <Motif name={AVATAR_MOTIF[f.id]} palette={signPalette(dye)} width={58} />
          </Press>
        ))}
      </View>
      <Txt v="strong" style={s.label}>{t.profile.ground}</Txt>
      <View style={s.grid}>
        {SIGN_DYES.map((d) => (
          <Press key={d} onPress={() => setDye(d)} style={[s.option, { borderColor: dye === d ? c.ink : 'transparent' }]} accessibilityLabel={t.profile.dyes[d as keyof UiStrings['profile']['dyes']]} accessibilityState={{ selected: dye === d }}>
            <View style={[s.swatch, { backgroundColor: DYE[d], borderColor: c.line }]} />
          </Press>
        ))}
      </View>
    </Sheet>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 16 },
  input: { ...FIELD, minHeight: 58, borderWidth: 2, paddingHorizontal: 14, fontFamily: FONT.kilim, fontSize: 24 },
  label: { marginTop: 18, marginBottom: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  option: { width: '25%', minHeight: 64, alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
  swatch: { width: 58, height: 44, borderWidth: 1 },
});
