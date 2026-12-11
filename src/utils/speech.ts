import * as Speech from 'expo-speech';
import { Platform } from 'react-native';

/**
 * Kurmanji text-to-speech.
 *
 * Neither iOS nor most Android devices ship a Kurdish (ku / kmr) voice. When a
 * voice is missing, expo-speech silently falls back to the *system* voice —
 * usually English — which mangles Kurmanji (x, q, w, ê, î, û). So the voice is
 * chosen explicitly:
 *   1. a Kurdish voice, when the device has one;
 *   2. otherwise a Turkish voice: Kurmanji's Latin (Hawar) alphabet was modelled
 *      on Turkish spelling (c, ç, ş, j), so a Turkish voice reads it
 *      far more faithfully than an English one;
 *   3. otherwise the language tag alone and let the engine decide.
 */

interface VoiceChoice {
  language: string;
  voice?: string;
}

const isKurdish = (lang: string) => /^(ku|kmr|ckb)([-_]|$)/i.test(lang);
const isTurkish = (lang: string) => /^tr([-_]|$)/i.test(lang);

/** Pure voice pick, exported for tests. */
export function pickKurmanjiVoice(voices: { identifier: string; language: string; quality?: string }[]): VoiceChoice {
  const byQuality = (a: { quality?: string }, b: { quality?: string }) =>
    (b.quality === 'Enhanced' ? 1 : 0) - (a.quality === 'Enhanced' ? 1 : 0);
  // Prefer Kurmanji ('ku', 'kmr') over Sorani ('ckb'), which uses another script.
  const kurmanji = voices.filter((v) => isKurdish(v.language) && !/^ckb/i.test(v.language)).sort(byQuality)[0];
  if (kurmanji) return { language: kurmanji.language, voice: kurmanji.identifier };
  const turkish = voices.filter((v) => isTurkish(v.language)).sort(byQuality)[0];
  if (turkish) return { language: turkish.language, voice: turkish.identifier };
  return { language: 'tr-TR' };
}

let cachedChoice: VoiceChoice | null = null;
async function voiceChoice(): Promise<VoiceChoice> {
  if (cachedChoice) return cachedChoice;
  try {
    const voices = (await Speech.getAvailableVoicesAsync()) ?? [];
    const choice = pickKurmanjiVoice(voices);
    // Android reports no voices until its TTS engine has started: only cache a
    // real answer, so a Kurdish/Turkish voice is still found on a later tap.
    if (voices.length > 0) cachedChoice = choice;
    return choice;
  } catch {
    return { language: 'tr-TR' };
  }
}

// Every request supersedes the previous one: a fast double tap (or normal then
// slow) plays only the last request instead of queueing both.
let requestSeq = 0;

export async function speakKurdish(text: string, slow: boolean = false): Promise<void> {
  if (Platform.OS === 'web') return; // browser voices rarely cover Kurmanji
  const request = ++requestSeq;
  try {
    const choice = await voiceChoice();
    if (request !== requestSeq) return;
    // Stop whatever is playing and give the native engine a moment to reset
    // (avoids a known iOS synthesizer freeze when speak follows stop at once).
    await Speech.stop();
    await new Promise((resolve) => setTimeout(resolve, 50));
    if (request !== requestSeq) return;
    Speech.speak(text, {
      language: choice.language,
      voice: choice.voice,
      pitch: 1.0,
      rate: slow ? 0.58 : 0.88,
    });
  } catch (e) {
    console.warn('[Fêrbûn Speech] Failed to speak:', e);
  }
}
