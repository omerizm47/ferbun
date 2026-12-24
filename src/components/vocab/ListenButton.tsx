import React, { useEffect, useSyncExternalStore } from 'react';
import { StyleProp, StyleSheet, ViewStyle } from 'react-native';
import { useColors } from '../../theme/themeContext';
import { useTrackContent } from '../../hooks/useTrackContent';
import { useT } from '../../i18n/LanguageProvider';
import { playWord, recordingNow, stopWord, watchReading } from '../../utils/sounds';
import { WORD_AUDIO } from '../../utils/wordAudioFiles';
import Icon from '../ui/Icon';
import Press from '../ui/Press';

interface Props {
  /** Vocabulary id. */
  wordId: string;
  /** The word as it stands beside the button. */
  word: string;
  style?: StyleProp<ViewStyle>;
}

/** Its width and height, for a text beside it that has to leave the room. */
export const LISTEN_SIZE = 48;

/** Reads a word aloud, and is lit while it does. Renders nothing for a word nobody has recorded. */
export default function ListenButton({ wordId, word, style }: Props) {
  const c = useColors();
  const t = useT();
  const recording = useTrackContent().getRecording(wordId);
  const sound = recording && WORD_AUDIO[recording.clip];
  const heard = useSyncExternalStore(watchReading, recordingNow, recordingNow) === sound;
  // A word does not outlast its place on the screen: over the next card it could give the answer away.
  useEffect(() => () => { if (sound !== undefined) stopWord(sound); }, [sound]);
  if (sound === undefined) return null;
  return (
    <Press onPress={() => playWord(sound)} style={[s.button, style]} accessibilityLabel={t.words.listen(word)}>
      <Icon name="listen" color={heard ? c.action : c.ink} size={27} />
    </Press>
  );
}

const s = StyleSheet.create({ button: { width: LISTEN_SIZE, height: LISTEN_SIZE, alignItems: 'center', justifyContent: 'center' } });
