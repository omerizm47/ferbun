import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SPACING, FONT_SIZE, ThemeColors } from '../../theme';
import { useColors } from '../../theme/ThemeProvider';
import { useChrome } from '../../hooks/useChrome';
import { useT } from '../../i18n/LanguageProvider';
import Button from '../ui/Button';
import { ROUND_LIMIT_SECONDS, START_SECONDS, UNTIMED_CARDS } from './round';

interface Props {
  best: number;
  met: number;
  toppedUp: boolean;
  /** A screen reader takes longer to read a card than the clock allows, so only the round without one is offered. */
  untimedOnly: boolean;
  onStart: (timed: boolean) => void;
}

export default function StartPanel({ best, met, toppedUp, untimedOnly, onStart }: Props) {
  const c = useColors();
  const t = useT();
  const chrome = useChrome();
  const s = useMemo(() => makeStyles(c), [c]);
  return (
    <View style={s.fill}>
      <ScrollView contentContainerStyle={s.content} alwaysBounceVertical={false}>
        <Ionicons name="flame" size={84} color={c.fire[600]} />
        {chrome.rapidFireTitle ? <Text style={s.taught} maxFontSizeMultiplier={1.5}>{chrome.rapidFireTitle}</Text> : null}
        <Text style={s.title} accessibilityRole="header">{t.marathon.welcome}</Text>
        <Text style={s.text}>
          {untimedOnly ? t.marathon.howToUntimed(UNTIMED_CARDS) : t.marathon.howTo(START_SECONDS, ROUND_LIMIT_SECONDS)}
        </Text>
        <Text style={s.text}>{toppedUp ? t.marathon.askedToppedUp(met) : t.marathon.askedMet(met)}</Text>
        <Text style={s.best}>{t.marathon.bestScore(best)}</Text>
      </ScrollView>
      <View style={s.actions}>
        {untimedOnly ? (
          <Button label={t.marathon.start} icon="play" onPress={() => onStart(false)} />
        ) : (
          <>
            <Button label={t.marathon.start} icon="play" onPress={() => onStart(true)} />
            <Button
              label={t.marathon.startUntimed}
              variant="secondary"
              accessibilityHint={t.marathon.howToUntimed(UNTIMED_CARDS)}
              onPress={() => onStart(false)}
            />
          </>
        )}
      </View>
    </View>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  fill: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: SPACING.lg, gap: SPACING.md },
  taught: { fontSize: FONT_SIZE.xxl, fontWeight: '800', color: c.fireText, letterSpacing: -0.5, textAlign: 'center' },
  title: { fontSize: FONT_SIZE.md, fontWeight: '600', color: c.midnight[800], textAlign: 'center' },
  text: { fontSize: FONT_SIZE.sm, color: c.gray[600], textAlign: 'center' },
  best: { fontSize: FONT_SIZE.sm, fontWeight: '700', color: c.midnight[800], textAlign: 'center' },
  actions: { paddingHorizontal: SPACING.lg, paddingBottom: SPACING.md, gap: SPACING.sm },
});
