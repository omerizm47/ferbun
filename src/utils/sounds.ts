import { AppState } from 'react-native';
import { AudioMode, AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { useSettingsStore } from '../stores/settingsStore';

const SOUNDS = {
  click: require('../../assets/sounds/click.wav'),
  correct: require('../../assets/sounds/correct.mp3'),
  wrong: require('../../assets/sounds/wrong.mp3'),
  success: require('../../assets/sounds/success.mp3'),
};

type SoundKey = keyof typeof SOUNDS;
const SOUND_KEYS = Object.keys(SOUNDS) as SoundKey[];

const players: Partial<Record<SoundKey, AudioPlayer>> = {};

/**
 * UI feedback honours the ringer/silent switch and plays over the learner's
 * own music instead of stopping it. Nothing is ever recorded.
 */
const FEEDBACK_MODE: Partial<AudioMode> = {
  playsInSilentMode: false,
  interruptionMode: 'mixWithOthers',
  shouldPlayInBackground: false,
  allowsRecording: false,
};
/** A word is read because the learner asked to hear it, so the silent switch does not mute it. */
const WORD_MODE: Partial<AudioMode> = { ...FEEDBACK_MODE, playsInSilentMode: true };

function playerFor(key: SoundKey): AudioPlayer {
  // The session stays open between sounds: closing and reopening it around every
  // tap would delay the next one, and in this mode it does not affect other apps.
  return (players[key] ??= createAudioPlayer(SOUNDS[key], { keepAudioSessionActive: true }));
}

/**
 * Preload all UI feedback sounds into memory at app startup, so they answer a
 * tap without a loading delay.
 */
export async function preloadSounds(): Promise<void> {
  try {
    await setAudioModeAsync(FEEDBACK_MODE);
    SOUND_KEYS.forEach(playerFor);
  } catch (e) {
    console.warn('[Fêrbûn Sounds] Failed to preload sounds:', e);
  }
}

/** Play a UI feedback sound from its beginning, loading it first if the preload did not. */
export async function playSound(key: SoundKey): Promise<void> {
  if (!useSettingsStore.getState().soundEffectsEnabled) return;
  // The mode a word is read in would let this through the silent switch, so it
  // waits for the switch to count again, and a word being read has the floor.
  await feedbackMode;
  if (reading) return;

  try {
    const player = playerFor(key);
    // A player that has not started yet may still be loading, and seeking then
    // is an error on iOS. It is at the beginning anyway.
    if (player.currentTime > 0) await player.seekTo(0);
    player.play();
  } catch (e) {
    console.warn('[Fêrbûn Sounds] Failed to play sound:', e);
  }
}

/** Longer than any recording. Ends one whose end was never reported. */
const LONGEST_WORD_MS = 5000;

/** The word being read, if any. */
let reading: {
  recording: number;
  player: AudioPlayer;
  subscriptions: { remove: () => void }[];
  timer: ReturnType<typeof setTimeout>;
} | null = null;

/** Settles when the feedback mode is back after a word. */
let feedbackMode: Promise<void> = Promise.resolve();

function release(): void {
  if (!reading) return;
  const { player, subscriptions, timer } = reading;
  reading = null;
  clearTimeout(timer);
  subscriptions.forEach((subscription) => subscription.remove());
  // On iOS a removed player goes on to its end unless it is stopped first.
  player.pause();
  player.remove();
  // remove() only takes it off expo-audio's list. This frees the native player.
  player.release();
}

function endWord(): void {
  release();
  feedbackMode = setAudioModeAsync(FEEDBACK_MODE)
    .catch((e) => console.warn('[Fêrbûn Sounds] Failed to restore the audio mode:', e));
}

/**
 * Read a word aloud from its recording. Asking again starts it over, and another
 * word takes the place of the one being read. The sound effects setting is not
 * asked: this is what the learner tapped for, not feedback on something else.
 */
export async function playWord(recording: number): Promise<void> {
  release();
  let player: AudioPlayer | undefined;
  // Another word may take over while this one gets ready.
  const isReading = () => reading !== null && reading.player === player;
  const end = () => { if (isReading()) endWord(); };
  try {
    player = createAudioPlayer(recording, { keepAudioSessionActive: true });
    reading = {
      recording,
      player,
      subscriptions: [
        player.addListener('playbackStatusUpdate', (status) => { if (status.didJustFinish) end(); }),
        // expo-audio would go on with the word when the learner is back, however much later.
        AppState.addEventListener('change', (state) => { if (state === 'background') end(); }),
      ],
      timer: setTimeout(end, LONGEST_WORD_MS),
    };
    await setAudioModeAsync(WORD_MODE);
    if (isReading()) player.play();
  } catch (e) {
    if (!player || isReading()) endWord();
    console.warn('[Fêrbûn Sounds] Failed to read a word:', e);
  }
}

/** Stop the word being read: any word, or only if it is this one. */
export function stopWord(recording?: number): void {
  if (reading && (recording === undefined || recording === reading.recording)) endWord();
}

/** Unload all UI sounds from memory to free up resources. */
export async function unloadSounds(): Promise<void> {
  release();
  for (const key of SOUND_KEYS) {
    try {
      players[key]?.remove();
    } catch (e) {
      console.warn('[Fêrbûn Sounds] Failed to unload sound:', key, e);
    }
    delete players[key];
  }
}
