import React, { useEffect, useState } from 'react';
import { BackHandler, ScrollView, StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DYE, FIELD, FONT, GUTTER, MAX_WIDTH, lightColors } from '../theme';
import { useTheme } from '../theme/themeContext';
import { useLang } from '../i18n/LanguageProvider';
import type { Lang } from '../i18n/types';
import { TrackId, getTrack } from '../data/tracks';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { MotifName, THEME_MOTIF, unitMotif } from '../kilim/motifs';
import { palette } from '../kilim/palettes';
import { TRACK_IDS } from '../stores/progressMigration';
import { useProgressStore } from '../stores/progressStore';
import { haptics } from '../utils/haptics';
import Band, { Fringe } from '../components/kilim/Band';
import Motif from '../components/kilim/Motif';
import { Wordmark } from '../components/kilim/Mark';
import WeaveIn from '../components/kilim/WeaveIn';
import AboveKeyboard from '../components/ui/AboveKeyboard';
import Btn from '../components/ui/Btn';
import Icon from '../components/ui/Icon';
import { Pips } from '../components/ui/Lozenges';
import Press from '../components/ui/Press';
import SystemBar from '../components/ui/SystemBar';
import TopBar from '../components/ui/TopBar';
import Txt from '../components/ui/Txt';

const STEPS = 4;

/** Where the last answer leads: into the first lesson, or into the test that finds a later one. */
export type SetupExit = 'lesson' | 'placement';

/** First run, one question a page: which language to be spoken to in, which Kurdish to learn, a name for the cloth, and how much they know. */
export default function SetupScreen({ onComplete }: { onComplete: (to: SetupExit) => void }) {
  const { chosen } = useLang();
  const { colors: c } = useTheme();
  const still = useReducedMotion();
  const [step, setStep] = useState(chosen ? 1 : 0);
  const next = () => setStep((n) => n + 1);
  const back = () => setStep((n) => n - 1);

  useEffect(() => {
    if (step === 0) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { setStep((n) => n - 1); return true; });
    return () => sub.remove();
  }, [step]);

  return (
    <View style={[s.fill, { backgroundColor: step === 0 ? DYE.fire : c.wall }]}>
      <Animated.View key={step} style={s.fill} entering={still ? undefined : FadeIn.duration(220)}>
        {step === 0 ? <LanguageStep onNext={next} />
          : step === 1 ? <VarietyStep onNext={next} onBack={back} />
          : step === 2 ? <NameStep onNext={next} onBack={back} />
          : <LevelStep onNext={onComplete} onBack={back} />}
      </Animated.View>
    </View>
  );
}

function LanguageStep({ onNext }: { onNext: () => void }) {
  const { t, setLang } = useLang();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const options: { id: Lang; name: string; sub: string }[] = [
    { id: 'en', name: t.setup.englishName, sub: t.setup.englishSub },
    { id: 'tr', name: t.setup.turkishName, sub: t.setup.turkishSub },
  ];
  // Wide screens show more motifs, not bigger ones.
  const cells = Math.max(4, Math.round(width / 100));
  return (
    <View style={s.fill}>
      <SystemBar over="dark" />
      <View style={s.brand} accessible accessibilityRole="header" accessibilityLabel="Fêrbûn">
        <Wordmark width={Math.min(width - 72, 360)} />
      </View>
      <WeaveIn motif={unitMotif(9)} palette={palette(0)} width={width} at={cells - 1} cells={Array.from({ length: cells }, () => 'woven' as const)} animate silent />
      <View style={[s.choices, { paddingBottom: insets.bottom + 24 }]}>
        {options.map((o) => (
          <Press key={o.id} onPress={() => { setLang(o.id); onNext(); }} feel="medium" style={s.language} accessibilityLabel={`${o.name}. ${o.sub}`}>
            <View style={s.fill}>
              <Txt v="lead" color={lightColors.ink}>{o.name}</Txt>
              <Txt color={lightColors.ink2}>{o.sub}</Txt>
            </View>
            <Icon name="next" color={DYE.fire} size={28} />
          </Press>
        ))}
      </View>
    </View>
  );
}

const FIGURE: Record<TrackId, number> = { kmr: 0, ckb: 1 };

function VarietyStep({ onNext, onBack }: { onNext: () => void; onBack: () => void }) {
  const { colors: c } = useTheme();
  const { t } = useLang();
  const insets = useSafeAreaInsets();
  const setActiveTrack = useProgressStore((st) => st.setActiveTrack);

  return (
    <View style={[s.fill, { backgroundColor: c.wall }]}>
      <SystemBar />
      <TopBar onExit={onBack} exit="back"><Pips filled={2} total={STEPS} color={c.ink} label={t.setup.stepA11y(2, STEPS)} /></TopBar>
      <ScrollView contentContainerStyle={[s.cards, { paddingBottom: insets.bottom + 24 }]} showsVerticalScrollIndicator={false}>
        <Txt v="lead" accessibilityRole="header">{t.setup.varietyTitle}</Txt>
        <Txt color={c.ink2} style={s.hint}>{t.setup.varietySub}</Txt>
        {TRACK_IDS.map((id) => {
          const { endonym, content } = getTrack(id);
          const place = t.setup.spokenIn[id];
          const size = t.setup.size(content.getTotalLessons(), content.vocabulary.length, content.stories.length);
          const note = id === 'ckb' ? t.setup.ckbNote : '';
          return (
            <OptionCard
              key={id}
              motif={unitMotif(FIGURE[id])}
              look={FIGURE[id]}
              title={endonym}
              onPress={() => { setActiveTrack(id); onNext(); }}
              accessibilityLabel={[t.settings.varietyNames[id], place.replace(/\.$/, ''), size, note].filter(Boolean).join('. ')}
            >
              <Txt>{place}</Txt>
              <Txt v="small" color={c.ink2} style={s.sub}>{size}</Txt>
              {note ? <Txt v="small" color={c.ink2} style={s.sub}>{note}</Txt> : null}
            </OptionCard>
          );
        })}
      </ScrollView>
    </View>
  );
}

/** The end of the cloth, and the learner writes on it. */
function NameStep({ onNext, onBack }: { onNext: () => void; onBack: () => void }) {
  const { colors: c, scheme } = useTheme();
  const { t } = useLang();
  const width = Math.min(useWindowDimensions().width, MAX_WIDTH);
  const insets = useSafeAreaInsets();
  const { displayName, setDisplayName } = useProgressStore();
  const [name, setName] = useState(displayName);
  const [focused, setFocused] = useState(false);
  const fontSize = name.length <= 9 ? 38 : name.length <= 14 ? 28 : 20;

  const goOn = () => {
    setDisplayName(name.trim());
    haptics.success();
    onNext();
  };

  return (
    <AboveKeyboard style={[s.fill, { backgroundColor: c.wall }]}>
      <SystemBar />
      <TopBar onExit={onBack} exit="back" right={name.trim() ? undefined : <Press onPress={goOn} feel="none" style={s.skip}><Txt v="strong">{t.common.skip}</Txt></Press>}>
        <Pips filled={3} total={STEPS} color={c.ink} label={t.setup.stepA11y(3, STEPS)} />
      </TopBar>
      <ScrollView contentContainerStyle={s.nameScroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={s.question}>
          <Txt v="lead" accessibilityRole="header">{t.setup.nameTitle}</Txt>
          <Txt color={c.ink2} style={s.sub}>{t.setup.nameSub}</Txt>
        </View>
        <View style={{ width }}>
          <Band motif={unitMotif(4)} palette={palette(4)} width={width} cells={Array.from({ length: 6 }, () => 'woven' as const)} />
          {/* A light patch in the cloth, edged like every other field, so it is plain that this can be written on. */}
          <View style={s.cloth}>
            <TextInput
              style={[s.name, { fontSize, borderColor: focused ? DYE.fire : DYE.camel }]}
              value={name}
              onChangeText={setName}
              placeholder={t.setup.namePlaceholder}
              placeholderTextColor={lightColors.ink2}
              selectionColor={DYE.fire}
              cursorColor={DYE.fire}
              keyboardAppearance={scheme}
              maxLength={24}
              autoFocus
              autoCorrect={false}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              returnKeyType="done"
              onSubmitEditing={goOn}
              accessibilityLabel={t.setup.namePlaceholder}
              maxFontSizeMultiplier={1.1}
            />
          </View>
          <Fringe width={width} woven />
        </View>
      </ScrollView>
      <View style={[s.foot, { paddingBottom: focused ? 10 : insets.bottom + 14 }]}>
        <Btn label={t.common.continue} onPress={goOn} feel="none" />
      </View>
    </AboveKeyboard>
  );
}

/** The last answer leads straight on, into a lesson or into the test. */
function LevelStep({ onNext, onBack }: { onNext: (to: SetupExit) => void; onBack: () => void }) {
  const { colors: c } = useTheme();
  const { t } = useLang();
  const insets = useSafeAreaInsets();
  const options: { to: SetupExit; motif: MotifName; look: number; title: string; sub: string }[] = [
    { to: 'lesson', motif: 'wheat', look: 1, title: t.setup.levelNew, sub: t.setup.levelNewSub },
    { to: 'placement', motif: THEME_MOTIF.places, look: 6, title: t.setup.levelSome, sub: t.setup.levelSomeSub },
  ];
  return (
    <View style={[s.fill, { backgroundColor: c.wall }]}>
      <SystemBar />
      <TopBar onExit={onBack} exit="back"><Pips filled={4} total={STEPS} color={c.ink} label={t.setup.stepA11y(4, STEPS)} /></TopBar>
      <ScrollView contentContainerStyle={[s.cards, { paddingBottom: insets.bottom + 24 }]} showsVerticalScrollIndicator={false}>
        <Txt v="lead" accessibilityRole="header" style={s.lead}>{t.setup.levelTitle}</Txt>
        {options.map((o) => (
          <OptionCard key={o.to} motif={o.motif} look={o.look} title={o.title} plain onPress={() => onNext(o.to)} accessibilityLabel={`${o.title}. ${o.sub}`}>
            <Txt>{o.sub}</Txt>
          </OptionCard>
        ))}
      </ScrollView>
    </View>
  );
}

/** One answer to a question of the first run. A tap on it is the answer; there is nothing to confirm. */
function OptionCard({ motif, look, title, plain, onPress, accessibilityLabel, children }: {
  motif: MotifName;
  look: number;
  title: string;
  /** In the learner's own language, so in the face made for reading. */
  plain?: boolean;
  onPress: () => void;
  accessibilityLabel: string;
  children: React.ReactNode;
}) {
  const { colors: c } = useTheme();
  return (
    <Press onPress={onPress} feel="medium" style={[s.card, { backgroundColor: c.raised, borderColor: c.line }]} accessibilityLabel={accessibilityLabel}>
      <View style={s.cardTitle}>
        <Motif name={motif} palette={palette(look)} width={60} />
        <Txt v={plain ? 'lead' : 'heading'} style={s.fill}>{title}</Txt>
        <Icon name="next" color={c.ink} size={26} />
      </View>
      {children}
    </Press>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  brand: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  choices: { gap: 12, paddingHorizontal: GUTTER, paddingTop: 24, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  language: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 20, paddingVertical: 18, backgroundColor: lightColors.wall },
  question: { paddingHorizontal: GUTTER, paddingTop: 6, paddingBottom: 20, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  sub: { marginTop: 4 },
  cards: { gap: 14, paddingHorizontal: GUTTER, paddingTop: 6, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  hint: { marginTop: -10, marginBottom: 6 },
  lead: { marginBottom: 6 },
  card: { borderWidth: 1.5, padding: 18 },
  cardTitle: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 12 },
  nameScroll: { flexGrow: 1, alignItems: 'center' },
  cloth: { backgroundColor: DYE.walnut, paddingHorizontal: GUTTER, paddingVertical: 14 },
  name: { ...FIELD, minHeight: 80, backgroundColor: lightColors.wall, color: DYE.walnut, borderWidth: 3, textAlign: 'center', fontFamily: FONT.kilim, paddingHorizontal: 12, paddingVertical: 8 },
  skip: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 10 },
  foot: { paddingHorizontal: GUTTER, paddingTop: 10, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
});
