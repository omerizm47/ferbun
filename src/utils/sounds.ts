import { AppState } from 'react-native';
import { Audio } from 'expo-av';
import { useSettingsStore } from '../stores/settingsStore';

const SOUNDS = {
  click: require('../../assets/sounds/click.wav'),
  correct: require('../../assets/sounds/correct.mp3'),
  wrong: require('../../assets/sounds/wrong.mp3'),
  success: require('../../assets/sounds/success.mp3'),
};

const loadedSounds: Record<string, Audio.Sound> = {};

/** UI feedback honours the ringer/silent switch. Nothing is ever recorded. */
const FEEDBACK_MODE = { playsInSilentModeIOS: false, staysActiveInBackground: false, allowsRecordingIOS: false };
/** A word is read because the learner asked to hear it, so the silent switch does not mute it. */
const WORD_MODE = { ...FEEDBACK_MODE, playsInSilentModeIOS: true };

/**
 * Preload all UI feedback sounds into memory at app startup.
 * This guarantees zero playback latency on user interactions.
 */
export async function preloadSounds(): Promise<void> {
  try {
    await Audio.setAudioModeAsync(FEEDBACK_MODE);

    for (const [key, value] of Object.entries(SOUNDS)) {
      if (!loadedSounds[key]) {
        const { sound } = await Audio.Sound.createAsync(value);
        loadedSounds[key] = sound;
        // On Android a sound that has ended but was not stopped keeps the learner's own music turned down.
        sound.setOnPlaybackStatusUpdate((status) => {
          if (status.isLoaded && status.didJustFinish) sound.stopAsync().catch(() => {});
        });
      }
    }
  } catch (e) {
    console.warn('[Fêrbûn Sounds] Failed to preload sounds:', e);
  }
}

/**
 * Play a preloaded UI feedback sound effect instantly.
 */
export async function playSound(soundKey: keyof typeof SOUNDS): Promise<void> {
  const enabled = useSettingsStore.getState().soundEffectsEnabled;
  if (!enabled) return;
  // The mode a word is read in would let this through the silent switch, so it
  // waits for the switch to count again, and a word being read has the floor.
  await feedbackMode;
  if (reading) return;

  try {
    const sound = loadedSounds[soundKey];
    if (sound) {
      // Rewind to beginning and play immediately
      await sound.setPositionAsync(0);
      await sound.playAsync();
    } else {
      // Fallback load & play if not preloaded yet
      const { sound: newSound } = await Audio.Sound.createAsync(
        SOUNDS[soundKey],
        { shouldPlay: true }
      );
      loadedSounds[soundKey] = newSound;
      
      newSound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          newSound.unloadAsync();
          delete loadedSounds[soundKey];
        }
      });
    }
  } catch (e) {
    console.warn('[Fêrbûn Sounds] Failed to play sound:', e);
  }
}

/** Longer than any recording. Ends one whose end was never reported. */
const LONGEST_WORD_MS = 5000;

/** The word being read, if any. */
let reading: { recording: number; sound: Audio.Sound; timer: ReturnType<typeof setTimeout>; subscription: { remove: () => void } } | null = null;

/** Settles when the feedback mode is back after a word. */
let feedbackMode: Promise<void> = Promise.resolve();

const watchers = new Set<() => void>();
const tellWatchers = () => watchers.forEach((tell) => tell());
/** For a button that shows that its word is being heard: the recording being read, and a way to hear of changes. */
export const recordingNow = (): number | undefined => reading?.recording;
export function watchReading(tell: () => void): () => void {
  watchers.add(tell);
  return () => { watchers.delete(tell); };
}

function release(): void {
  if (!reading) return;
  const { sound, timer, subscription } = reading;
  reading = null;
  clearTimeout(timer);
  subscription.remove();
  // Unloading silences it too. One that is still loading is unloaded by playWord, when it finds that its turn is over.
  sound.unloadAsync().catch(() => {});
  tellWatchers();
}

function endWord(): void {
  release();
  feedbackMode = Audio.setAudioModeAsync(FEEDBACK_MODE)
    .catch((e) => console.warn('[Fêrbûn Sounds] Failed to restore the audio mode:', e));
}

/**
 * Read a word aloud from its recording. Asking again starts it over, and another
 * word takes the place of the one being read. The sound effects setting is not
 * asked: this is what the learner tapped for, not feedback on something else.
 */
export async function playWord(recording: number): Promise<void> {
  release();
  const sound = new Audio.Sound();
  // Another word may take over while this one gets ready.
  const isReading = () => reading?.sound === sound;
  const end = () => { if (isReading()) endWord(); };
  reading = {
    recording,
    sound,
    timer: setTimeout(end, LONGEST_WORD_MS),
    // expo-av would go on with the word when the learner is back, however much later.
    subscription: AppState.addEventListener('change', (state) => { if (state === 'background') end(); }),
  };
  tellWatchers();
  try {
    sound.setOnPlaybackStatusUpdate((status) => { if (status.isLoaded && status.didJustFinish) end(); });
    await Audio.setAudioModeAsync(WORD_MODE);
    if (!isReading()) return;
    await sound.loadAsync(recording);
    if (isReading()) await sound.playAsync(); else await sound.unloadAsync();
  } catch (e) {
    end();
    console.warn('[Fêrbûn Sounds] Failed to read a word:', e);
  }
}

/** Stop the word being read: any word, or only if it is this one. */
export function stopWord(recording?: number): void {
  if (reading && (recording === undefined || recording === reading.recording)) endWord();
}

/**
 * Unload all UI sounds from memory to free up resources.
 */
export async function unloadSounds(): Promise<void> {
  release();
  for (const key of Object.keys(loadedSounds)) {
    try {
      await loadedSounds[key].unloadAsync();
      delete loadedSounds[key];
    } catch (e) {
      console.warn('[Fêrbûn Sounds] Failed to unload sound:', key, e);
    }
  }
}
