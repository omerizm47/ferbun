import { AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';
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
    // UI feedback honours the ringer/silent switch and plays over the learner's
    // own music instead of stopping it. Nothing is ever recorded.
    await setAudioModeAsync({
      playsInSilentMode: false,
      interruptionMode: 'mixWithOthers',
      shouldPlayInBackground: false,
      allowsRecording: false,
    });
    SOUND_KEYS.forEach(playerFor);
  } catch (e) {
    console.warn('[Fêrbûn Sounds] Failed to preload sounds:', e);
  }
}

/** Play a UI feedback sound from its beginning, loading it first if the preload did not. */
export async function playSound(key: SoundKey): Promise<void> {
  if (!useSettingsStore.getState().soundEffectsEnabled) return;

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

/** Unload all UI sounds from memory to free up resources. */
export async function unloadSounds(): Promise<void> {
  for (const key of SOUND_KEYS) {
    try {
      players[key]?.remove();
    } catch (e) {
      console.warn('[Fêrbûn Sounds] Failed to unload sound:', key, e);
    }
    delete players[key];
  }
}
