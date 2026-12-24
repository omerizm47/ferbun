import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useColors } from '../../theme/themeContext';
import { useT } from '../../i18n/LanguageProvider';
import type { VocabMastery, VocabWord } from '../../data/types';
import { calendarDaysSince, dayKey } from '../../utils/dates';
import { holdOf } from '../../utils/hold';
import { useWordFacts } from '../vocab/useWordFacts';
import Btn from '../ui/Btn';
import Meter from '../ui/Meter';
import Sheet from '../ui/Sheet';
import Txt from '../ui/Txt';
import Word from '../ui/Word';

interface Props {
  word: VocabWord;
  mastery?: VocabMastery;
  now: number;
  onClose: () => void;
  onPractice: (word: VocabWord) => void;
}

/** Everything known about one word, including when it comes round again. */
export default function WordSheet({ word, mastery, now, onClose, onPractice }: Props) {
  const c = useColors();
  const t = useT();
  const facts = useWordFacts()(word);
  const hold = holdOf(mastery?.masteryLevel);
  const level = [t.words.unseen, t.words.learning, t.words.familiar, t.words.mastered][hold];
  const nextAt = mastery?.nextReviewAt ? new Date(mastery.nextReviewAt) : null;
  const days = nextAt ? calendarDaysSince(dayKey(new Date(now)), nextAt) ?? 1 : 0;
  const when = !nextAt ? null : days < 1 ? t.words.dueNow : t.words.dueIn(days);
  const { example } = facts;

  return (
    <Sheet
      open
      onClose={onClose}
      footer={(
        <View style={s.ways}>
          <Btn label={t.words.practiceOne} onPress={() => onPractice(word)} />
          <Btn label={t.common.close} kind="outline" onPress={onClose} />
        </View>
      )}
    >
      <Word max={36} accessibilityRole="header">{word.wordKu}</Word>
      {facts.arabic ? <Txt v="lead" color={c.ink2} style={s.arabic} accessibilityLabel={t.words.arabicA11y(facts.arabic)}>{facts.arabic}</Txt> : null}
      <Txt color={c.ink2}>{[facts.grammar, facts.sense === facts.partOfSpeech ? undefined : facts.sense].filter(Boolean).join(' · ')}</Txt>
      <Txt v="lead" style={s.meaning}>{facts.gloss}</Txt>
      {facts.also ? <Txt color={c.ink2}>{facts.also}</Txt> : null}
      {facts.awaitingReview ? <Txt v="small" color={c.ink2}>{t.words.unconfirmed}</Txt> : null}
      <View style={s.gap} />
      {example ? (
        <View style={[s.block, { borderTopColor: c.line }]}>
          <Txt v="strong">{example.ku}</Txt>
          {example.gloss ? <Txt color={c.ink2}>{example.gloss}</Txt> : null}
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
  ways: { gap: 10 },
  meter: { width: 84 },
  arabic: { fontSize: 24, lineHeight: 36 },
  meaning: { marginTop: 14 },
  gap: { height: 18 },
  block: { borderTopWidth: 1.5, paddingVertical: 14, gap: 2 },
  hold: { flexDirection: 'row', alignItems: 'center', gap: 14 },
});
