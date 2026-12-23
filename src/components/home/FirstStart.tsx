import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, StatusBar, Pressable, ScrollView, BackHandler } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, SPACING, RADIUS, FONT_SIZE, SHADOWS, ThemeColors } from '../../theme';
import { useTheme } from '../../theme/ThemeProvider';
import { useLang } from '../../i18n/LanguageProvider';
import { trackSize } from '../../i18n/content';
import { TrackId, getTrack } from '../../data/tracks';
import { useProgressStore } from '../../stores/progressStore';
import { haptics } from '../../utils/haptics';
import Button from '../ui/Button';
import ActionCard from './ActionCard';

/** The recommended one first. */
const VARIETIES: TrackId[] = ['kmr', 'ckb'];

interface Props {
  /** 'home' when the learner would rather look around first. */
  onDone: (to: 'lesson' | 'placement' | 'home') => void;
}

/**
 * What a new learner is asked after the bridge language: which Kurdish, and
 * whether they know some already. The second answer is one tap that leads
 * straight on, so the first question is never more than a few taps away and
 * the lessons themselves do the explaining.
 */
export default function FirstStart({ onDone }: Props) {
  const insets = useSafeAreaInsets();
  const { colors: c, scheme } = useTheme();
  const { t, reopenPicker } = useLang();
  const s = useMemo(() => makeStyles(c), [c]);
  const setActiveTrack = useProgressStore((st) => st.setActiveTrack);
  const [step, setStep] = useState<'variety' | 'level'>('variety');
  const [variety, setVariety] = useState<TrackId>(() => useProgressStore.getState().activeTrack);

  const goBack = useCallback(() => {
    haptics.selection();
    if (step === 'level') setStep('variety');
    else reopenPicker();
  }, [step, reopenPicker]);

  // Android's back button. This lies outside the navigator, so nothing else would
  // handle it and the app would close.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { goBack(); return true; });
    return () => sub.remove();
  }, [goBack]);

  const confirmVariety = () => {
    setActiveTrack(variety);
    setStep('level');
  };

  return (
    <View style={[s.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle={scheme === 'dark' ? 'light-content' : 'dark-content'} />
      <View style={s.topBar}>
        <Pressable
          onPress={goBack}
          style={s.back}
          accessibilityRole="button"
          accessibilityLabel={step === 'variety' ? t.onboarding.changeLanguage : t.onboarding.goBack}
        >
          <Ionicons name="chevron-back" size={26} color={c.midnight[800]} />
        </Pressable>
        {step === 'level' && (
          <Pressable onPress={() => { haptics.selection(); onDone('home'); }} style={s.skip} accessibilityRole="button">
            <Text style={s.skipText}>{t.common.skip}</Text>
          </Pressable>
        )}
      </View>

      <ScrollView key={step} style={s.scroll} contentContainerStyle={s.scrollContent} alwaysBounceVertical={false}>
        {step === 'variety' ? (
          <>
            <Text style={s.title} accessibilityRole="header">{t.onboarding.varietyTitle}</Text>
            <Text style={s.subtitle}>{t.onboarding.varietySub}</Text>
            <View style={s.options} accessibilityRole="radiogroup">
              {VARIETIES.map((id) => {
                const track = getTrack(id);
                const { lessons, words, stories } = trackSize(track.content);
                const active = id === variety;
                const unfinished = track.policy.status === 'in_progress';
                const size = t.onboarding.varietySize(lessons, words, stories);
                const note = t.onboarding.varietyNotes[id];
                return (
                  <Pressable
                    key={id}
                    onPress={() => { haptics.selection(); setVariety(id); }}
                    style={[s.card, active && s.cardActive]}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: active }}
                    accessibilityLabel={[t.track.optionA11y(track.endonym, t.track.names[id]), unfinished && t.track.inProgress, size, note].filter(Boolean).join('. ')}
                  >
                    <View style={s.cardInfo}>
                      <View style={s.nameRow}>
                        <Text style={s.cardName}>{track.endonym}</Text>
                        {unfinished && <Text style={s.pill}>{t.track.inProgress}</Text>}
                      </View>
                      {t.track.names[id] !== track.endonym && <Text style={s.cardSub}>{t.track.names[id]}</Text>}
                      <Text style={s.cardSub}>{size}</Text>
                      {note ? <Text style={s.note}>{note}</Text> : null}
                    </View>
                    <Ionicons name={active ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={active ? c.fireText : c.gray[400]} />
                  </Pressable>
                );
              })}
            </View>
          </>
        ) : (
          <>
            <Text style={[s.title, s.titleAlone]} accessibilityRole="header">{t.onboarding.levelTitle}</Text>
            <ActionCard icon="leaf" color={COLORS.kurdish[600]} title={t.onboarding.levelNew} sub={t.onboarding.levelNewSub} onPress={() => onDone('lesson')} />
            <ActionCard icon="compass" color={COLORS.fire[600]} title={t.onboarding.levelSome} sub={t.onboarding.levelSomeSub} onPress={() => onDone('placement')} />
          </>
        )}
      </ScrollView>

      {step === 'variety' && (
        <View style={[s.footer, { paddingBottom: insets.bottom + SPACING.lg }]}>
          <Button label={t.common.continue} icon="arrow-forward" iconPosition="right" onPress={confirmVariety} />
        </View>
      )}
    </View>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.cream[50] },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: SPACING.sm, paddingTop: SPACING.xs },
  back: { width: 48, height: 48, justifyContent: 'center', alignItems: 'center' },
  skip: { minWidth: 48, minHeight: 48, justifyContent: 'center', alignItems: 'center', paddingHorizontal: SPACING.md },
  skipText: { fontSize: FONT_SIZE.sm, fontWeight: '700', color: c.gray[600] },

  scroll: { flex: 1 },
  scrollContent: { flexGrow: 1, justifyContent: 'center', width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: SPACING.lg, paddingBottom: SPACING.xl },
  title: { fontSize: 24, fontWeight: '800', color: c.midnight[800], textAlign: 'center', letterSpacing: -0.4 },
  titleAlone: { marginBottom: SPACING.xl },
  subtitle: { fontSize: FONT_SIZE.sm, color: c.gray[500], textAlign: 'center', marginTop: SPACING.sm, marginBottom: SPACING.xl, lineHeight: 20 },

  options: { gap: SPACING.md },
  card: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.md,
    backgroundColor: c.white, borderRadius: RADIUS.lg, padding: SPACING.lg,
    borderWidth: 2, borderColor: c.gray[200], ...SHADOWS.sm,
  },
  cardActive: { borderColor: c.fire[500], backgroundColor: c.fireSoft },
  cardInfo: { flex: 1 },
  nameRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: SPACING.sm },
  cardName: { fontSize: FONT_SIZE.lg, fontWeight: '800', color: c.midnight[800] },
  pill: { fontSize: FONT_SIZE.xs, fontWeight: '700', color: c.fireText, borderWidth: 1, borderColor: c.fireText, borderRadius: RADIUS.full, paddingHorizontal: SPACING.sm, paddingVertical: 1 },
  cardSub: { fontSize: FONT_SIZE.sm, color: c.gray[500], marginTop: 2 },
  note: { fontSize: FONT_SIZE.sm, lineHeight: 20, color: c.midnight[700], marginTop: SPACING.sm },

  footer: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: SPACING.lg, paddingTop: SPACING.sm },
});
