import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useColors } from '../../theme/themeContext';
import { useLang } from '../../i18n/LanguageProvider';
import { vocabExample, vocabGloss } from '../../i18n/content';
import { partOfSpeechLabel } from '../../i18n/partOfSpeech';
import type { VocabMastery, VocabWord } from '../../data/types';
import { calendarDaysSince, dayKey } from '../../utils/dates';
import { holdOf } from '../../utils/hold';
import Btn from '../ui/Btn';
import Meter from '../ui/Meter';
import Sheet from '../ui/Sheet';
import Txt from '../ui/Txt';
import Word from '../ui/Word';

/** Everything known about one word, including when it comes round again. */
export default function WordSheet({ word, mastery, now, onClose }: { word: VocabWord | null; mastery?: VocabMastery; now: number; onClose: () => void }) {
  const c = useColors();
  const { t, lang } = useLang();
  if (!word) return null;
  const hold = holdOf(mastery?.masteryLevel);
  const level = [t.words.unseen, t.words.learning, t.words.familiar, t.words.mastered][hold];
  const nextAt = mastery?.nextReviewAt ? new Date(mastery.nextReviewAt) : null;
  const when = !nextAt ? null : nextAt.getTime() <= now ? t.words.dueNow : t.words.dueIn(calendarDaysSince(dayKey(new Date(now)), nextAt) ?? 1);
  const example = vocabExample(word, lang);

  return (
    <Sheet open onClose={onClose} footer={<Btn label={t.common.close} kind="outline" onPress={onClose} />}>
      <Word max={36} accessibilityRole="header">{word.wordKu}</Word>
      <Txt color={c.ink2}>{partOfSpeechLabel(word.partOfSpeech, lang, word.gender)}</Txt>
      <Txt v="lead" style={s.meaning}>{vocabGloss(word, lang)}</Txt>
      {word.exampleKu ? (
        <View style={[s.block, { borderTopColor: c.line }]}>
          <Txt v="strong">{word.exampleKu}</Txt>
          {example ? <Txt color={c.ink2}>{example}</Txt> : null}
        </View>
      ) : null}
      <View style={[s.block, s.hold, { borderTopColor: c.line }]} accessible accessibilityLabel={[t.words.strength, level, when].filter(Boolean).join('. ')}>
        <View style={s.fill}>
          <Txt v="strong">{level}</Txt>
          {when ? <Txt v="small" color={c.ink2}>{when}</Txt> : null}
        </View>
        <Meter value={hold / 3} style={s.meter} />
      </View>
    </Sheet>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  meter: { width: 84 },
  meaning: { marginTop: 14, marginBottom: 18 },
  block: { borderTopWidth: 1.5, paddingVertical: 14, gap: 2 },
  hold: { flexDirection: 'row', alignItems: 'center', gap: 14 },
});
