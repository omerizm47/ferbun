import React, { useMemo, useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SPEAKERS, sourceUrl } from '../../data/recordings';
import type { VocabWord } from '../../data/types';
import { SPACING, RADIUS, FONT_SIZE, ThemeColors } from '../../theme';
import { useColors } from '../../theme/ThemeProvider';
import { useTightText } from '../../theme/useTightText';
import { announce } from '../../hooks/useAnnounce';
import { useLang } from '../../i18n/LanguageProvider';
import { wordStatus } from '../../i18n/content';
import { useTrackContent } from '../../hooks/useTrackContent';
import { useProgressStore } from '../../stores/progressStore';
import { haptics } from '../../utils/haptics';
import { openPage } from '../../utils/openPage';
import Button from '../ui/Button';
import ModalBackdrop from '../ui/ModalBackdrop';
import TextLink from '../ui/TextLink';
import UpperText from '../ui/UpperText';
import { fitWords } from '../flashcards/textFit';
import ListenButton, { LISTEN_SIZE } from './ListenButton';
import { stageColor, stageOf } from './stage';
import { useWordFacts } from './useWordFacts';

interface Props {
  /** The word to show, or null while the sheet is closed. */
  word: VocabWord | null;
  onClose: () => void;
  onPractice: (word: VocabWord) => void;
}

/** What the app knows about one word, and the two ways to go on with it. */
export default function WordSheet({ word, onClose, onPractice }: Props) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const c = useColors();
  const s = useMemo(() => makeStyles(c), [c]);
  // The sheet keeps its word while it slides away, instead of leaving empty.
  const [shown, setShown] = useState(word);
  if (word && word !== shown) setShown(word);
  return (
    <Modal visible={word !== null} transparent animationType="slide" onRequestClose={onClose}>
      <View style={s.overlay}>
        <ModalBackdrop onPress={onClose} />
        <View
          style={[s.sheet, { maxHeight: height - insets.top - SPACING.lg, paddingBottom: Math.max(SPACING.xl, insets.bottom + SPACING.md) }]}
          accessibilityViewIsModal
          onAccessibilityEscape={onClose}
        >
          <View style={s.handle} />
          {shown && <Details word={shown} s={s} onClose={onClose} onPractice={onPractice} />}
        </View>
      </View>
    </Modal>
  );
}

function Details({ word, s, onClose, onPractice }: { word: VocabWord; s: Styles } & Pick<Props, 'onClose' | 'onPractice'>) {
  const c = useColors();
  const { t } = useLang();
  const facts = useWordFacts()(word);
  const awaiting = facts.awaitingReview ? t.vocab.awaitingReview : undefined;
  const recording = useTrackContent().getRecording(word.id);
  const speaker = recording && SPEAKERS[recording.speaker];
  const mastery = useProgressStore((st) => st.vocabMastery[word.id]);
  const addWordToDeck = useProgressStore((st) => st.addWordToDeck);
  const { width, fontScale } = useWindowDimensions();
  // Next to an icon the labels would break inside a word.
  const tight = useTightText();

  const add = () => {
    if (!addWordToDeck(word.id)) return;
    haptics.success();
    // The button is gone and the status line has changed, both away from the finger.
    announce(t.story.wordAdded);
  };

  // The grammar line already has the part of speech.
  const sense = facts.sense === facts.partOfSpeech ? undefined : facts.sense;
  const wordRoom = width - 2 * SPACING.lg - (recording ? LISTEN_ROOM : 0);

  return (
    <>
      {/* The buttons stay in reach below; with large text the rest scrolls. */}
      <ScrollView style={s.scroll} contentContainerStyle={s.content} alwaysBounceVertical={false}>
        <View style={s.head}>
          <View
            style={s.headText}
            accessible
            accessibilityRole="header"
            accessibilityLabel={[`${word.wordKu}, ${facts.gloss}`, facts.grammar, sense, awaiting].filter(Boolean).join('. ')}
          >
            <Text style={[s.taught, { fontSize: fitWords(word.wordKu, FONT_SIZE.xxl, wordRoom, fontScale) }]}>{word.wordKu}</Text>
            <UpperText style={s.grammar}>{facts.grammar}</UpperText>
            {sense ? <Text style={s.note}>{sense}</Text> : null}
            {awaiting ? <Text style={s.awaiting}>{awaiting}</Text> : null}
          </View>
          <ListenButton wordId={word.id} word={word.wordKu} />
        </View>

        <View style={s.divider} />

        <View style={s.section}>
          <Text style={s.label}>{t.vocab.meaningLabel}</Text>
          <Text style={s.gloss}>{facts.gloss}</Text>
          {facts.also ? <Text style={s.note}>{facts.also}</Text> : null}
        </View>

        {facts.arabic ? (
          <View style={s.section}>
            <Text style={s.label}>{t.vocab.arabicLabel}</Text>
            <Text style={s.arabic}>{facts.arabic}</Text>
          </View>
        ) : null}

        {facts.example ? (
          <View style={s.section}>
            <Text style={s.label}>{t.vocab.exampleLabel}</Text>
            <Text style={s.exampleTaught}>{facts.example.ku}</Text>
            {facts.example.gloss ? <Text style={s.note}>{facts.example.gloss}</Text> : null}
          </View>
        ) : null}

        <View style={s.section}>
          <Text style={s.label}>{t.vocab.statusLabel}</Text>
          <View style={s.statusRow}>
            <View style={[s.dot, { backgroundColor: stageColor(stageOf(mastery), c) }]} />
            <Text style={s.status}>{wordStatus(mastery, t)}</Text>
          </View>
        </View>

        {recording && speaker ? (
          <TextLink label={t.vocab.readBy(speaker.name, speaker.licence)} onPress={() => openPage(sourceUrl(recording), t)} />
        ) : null}
      </ScrollView>

      <View style={s.actions}>
        <Button label={t.vocab.practiceWord} icon={tight ? undefined : 'albums-outline'} onPress={() => onPractice(word)} />
        {!mastery && <Button label={t.story.addWord} icon={tight ? undefined : 'add'} variant="secondary" haptic={false} onPress={add} />}
        <Button label={t.common.close} variant="ghost" onPress={onClose} />
      </View>
    </>
  );
}

/** The listen button and the space beside it. */
const LISTEN_ROOM = LISTEN_SIZE + SPACING.md;

type Styles = ReturnType<typeof makeStyles>;

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: c.white, borderTopLeftRadius: RADIUS.xl, borderTopRightRadius: RADIUS.xl, paddingHorizontal: SPACING.lg, paddingTop: SPACING.md },
  handle: { width: 36, height: 4, borderRadius: 2, backgroundColor: c.hairline, alignSelf: 'center', marginBottom: SPACING.md },
  scroll: { flexGrow: 0, flexShrink: 1 },
  content: { gap: SPACING.md },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.md },
  headText: { flex: 1 },
  taught: { fontSize: FONT_SIZE.xxl, fontWeight: '800', color: c.midnight[800] },
  grammar: { fontSize: FONT_SIZE.xs, color: c.gray[500], marginTop: 2 },
  awaiting: { alignSelf: 'flex-start', marginTop: SPACING.sm, fontSize: FONT_SIZE.xs, fontWeight: '700', color: c.warningText },
  divider: { height: 1, backgroundColor: c.gray[100] },
  section: { gap: 4 },
  label: { fontSize: 11, fontWeight: '800', color: c.gray[500], letterSpacing: 1 },
  gloss: { fontSize: FONT_SIZE.lg, fontWeight: '700', color: c.midnight[800] },
  note: { fontSize: FONT_SIZE.sm, color: c.gray[500] },
  arabic: { fontSize: FONT_SIZE.xl, color: c.midnight[800], writingDirection: 'rtl', textAlign: 'left' },
  exampleTaught: { fontSize: FONT_SIZE.md, fontWeight: '600', color: c.midnight[800], fontStyle: 'italic' },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  status: { flex: 1, fontSize: FONT_SIZE.sm, fontWeight: '600', color: c.gray[600] },
  actions: { gap: SPACING.sm, marginTop: SPACING.md },
});
