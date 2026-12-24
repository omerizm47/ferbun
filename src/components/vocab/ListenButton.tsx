import React, { useEffect } from 'react';
import { StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '../../theme/ThemeProvider';
import { useTrackContent } from '../../hooks/useTrackContent';
import { useT } from '../../i18n/LanguageProvider';
import { playWord, stopWord } from '../../utils/sounds';
import { WORD_AUDIO } from '../../utils/wordAudioFiles';

interface Props {
  /** Vocabulary id. */
  wordId: string;
  /** The word as it stands beside the button. */
  word: string;
}

/** Its width and height, for a text beside it that has to leave the room. */
export const LISTEN_SIZE = 44;

/** Reads a word aloud. Renders nothing for a word nobody has recorded. */
export default function ListenButton({ wordId, word }: Props) {
  const c = useColors();
  const t = useT();
  const recording = useTrackContent().getRecording(wordId);
  const sound = recording && WORD_AUDIO[recording.clip];
  // A word does not outlast its place on the screen: over the next card it could give the answer away.
  useEffect(() => () => { if (sound !== undefined) stopWord(sound); }, [sound]);
  if (sound === undefined) return null;
  return (
    <TouchableOpacity
      onPress={() => playWord(sound)}
      style={[styles.button, { backgroundColor: c.fireSoft }]}
      accessibilityRole="button"
      accessibilityLabel={t.vocab.listen(word)}
    >
      <Ionicons name="volume-high" size={22} color={c.fireText} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: { width: LISTEN_SIZE, height: LISTEN_SIZE, borderRadius: LISTEN_SIZE / 2, justifyContent: 'center', alignItems: 'center' },
});
