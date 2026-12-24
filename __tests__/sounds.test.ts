/** Sounds: the silent switch is respected, except for a word the learner asked to hear, and that word has the floor. */
type MockSound = { report: (status: object) => void; loadAsync: jest.Mock; playAsync: jest.Mock; stopAsync: jest.Mock; unloadAsync: jest.Mock };
const mockSounds: MockSound[] = [];
const mockCalls: string[] = [];

jest.mock('expo-av', () => {
  class Sound {
    report: (status: object) => void = () => {};
    loadAsync = jest.fn(async () => {});
    playAsync = jest.fn(async () => { mockCalls.push('play'); });
    setPositionAsync = jest.fn(async () => {});
    stopAsync = jest.fn(async () => {});
    unloadAsync = jest.fn(async () => {});
    setOnPlaybackStatusUpdate = (listener: (status: object) => void) => { this.report = listener; };
    constructor() { mockSounds.push(this); }
    static createAsync = jest.fn(async () => ({ sound: new Sound() }));
  }
  return { Audio: { Sound, setAudioModeAsync: jest.fn(async (mode: { playsInSilentModeIOS: boolean }) => { mockCalls.push(mode.playsInSilentModeIOS ? 'aloud' : 'quiet'); }) } };
});

import { AppState } from 'react-native';
import { Audio } from 'expo-av';
import { useSettingsStore } from '../src/stores/settingsStore';
import { playSound, playWord, preloadSounds, recordingNow, stopWord, unloadSounds, watchReading } from '../src/utils/sounds';

const ROJ = 101;
const AV = 102;
const finish = (sound: MockSound) => sound.report({ isLoaded: true, didJustFinish: true });

beforeEach(async () => {
  await unloadSounds();
  mockSounds.length = 0;
  mockCalls.length = 0;
  jest.clearAllMocks();
  useSettingsStore.setState({ soundEffectsEnabled: true });
});
afterEach(() => { stopWord(); jest.restoreAllMocks(); });

it('feedback stays quiet in silent mode, never records, and is loaded once', async () => {
  await preloadSounds();
  await preloadSounds();
  expect(Audio.setAudioModeAsync).toHaveBeenLastCalledWith({ playsInSilentModeIOS: false, staysActiveInBackground: false, allowsRecordingIOS: false });
  expect(mockSounds).toHaveLength(4);
  await playSound('correct');
  expect(mockSounds).toHaveLength(4);
});

it('feedback that has ended lets the learner’s own music be loud again', async () => {
  await preloadSounds();
  await playSound('click');
  expect(mockSounds[0].stopAsync).not.toHaveBeenCalled();
  finish(mockSounds[0]);
  expect(mockSounds[0].stopAsync).toHaveBeenCalledTimes(1);
});

describe('reading a word', () => {
  it('is heard in silent mode and with the sound effects off, and the switch is honoured again after it', async () => {
    useSettingsStore.setState({ soundEffectsEnabled: false });
    await playWord(ROJ);
    expect(mockSounds[0].loadAsync).toHaveBeenCalledWith(ROJ);
    expect(mockCalls).toEqual(['aloud', 'play']);
    finish(mockSounds[0]);
    expect(mockCalls).toEqual(['aloud', 'play', 'quiet']);
    expect(mockSounds[0].unloadAsync).toHaveBeenCalledTimes(1);
  });

  it('gives way to the next word, and only that one ends the reading', async () => {
    await playWord(ROJ);
    await playWord(AV);
    expect(mockSounds[0].unloadAsync).toHaveBeenCalledTimes(1);
    finish(mockSounds[0]);
    expect(mockCalls).not.toContain('quiet');
    finish(mockSounds[1]);
    expect(mockCalls.at(-1)).toBe('quiet');
  });

  it('is never heard when another word took over while it was loading: two quick taps are heard once', async () => {
    await Promise.all([playWord(ROJ), playWord(ROJ)]);
    expect(mockSounds.map((sound) => sound.playAsync.mock.calls.length)).toEqual([0, 1]);

    let loaded = () => {};
    const slow = playWord(AV);
    mockSounds[2].loadAsync.mockImplementationOnce(() => new Promise<void>((resolve) => { loaded = resolve; }));
    await new Promise((resolve) => setTimeout(resolve, 0));
    stopWord();
    mockSounds[2].unloadAsync.mockClear();
    loaded();
    await slow;
    expect(mockSounds[2].playAsync).not.toHaveBeenCalled();
    expect(mockSounds[2].unloadAsync).toHaveBeenCalledTimes(1);
  });

  it('stops when it is told to, and a stop meant for another word leaves it alone', async () => {
    await playWord(ROJ);
    stopWord(AV);
    expect(mockSounds[0].unloadAsync).not.toHaveBeenCalled();
    stopWord(ROJ);
    expect(mockSounds[0].unloadAsync).toHaveBeenCalledTimes(1);
    expect(mockCalls.at(-1)).toBe('quiet');
  });

  it('is over when the app goes to the background, instead of going on at the return', async () => {
    const listen = jest.spyOn(AppState, 'addEventListener');
    await playWord(ROJ);
    const [, change] = listen.mock.calls.at(-1)!;
    change('inactive');
    expect(mockSounds[0].unloadAsync).not.toHaveBeenCalled();
    change('background');
    expect(mockSounds[0].unloadAsync).toHaveBeenCalledTimes(1);
  });

  it('has the floor: feedback waits until it is over and the silent switch counts again', async () => {
    await playWord(ROJ);
    await playSound('click');
    expect(mockSounds).toHaveLength(1);

    let restored = () => {};
    jest.mocked(Audio.setAudioModeAsync).mockImplementationOnce(() => new Promise<void>((resolve) => { restored = resolve; }));
    finish(mockSounds[0]);
    const click = playSound('click');
    await Promise.resolve();
    expect(mockSounds).toHaveLength(1);
    restored();
    await click;
    expect(mockSounds).toHaveLength(2);
  });

  it('ends by itself when its end is never reported', async () => {
    jest.useFakeTimers();
    try {
      await playWord(ROJ);
      jest.advanceTimersByTime(5000);
      expect(mockSounds[0].unloadAsync).toHaveBeenCalledTimes(1);
      expect(recordingNow()).toBeUndefined();
    } finally {
      jest.useRealTimers();
    }
  });

  it('that fails never reaches the screen, and leaves the feedback working', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    jest.mocked(Audio.setAudioModeAsync).mockRejectedValueOnce(new Error('no audio'));
    await expect(playWord(ROJ)).resolves.toBeUndefined();
    expect(recordingNow()).toBeUndefined();
    await playSound('click');
    expect(mockSounds).toHaveLength(2);
  });

  it('tells its button when it is heard and when it is over', async () => {
    const seen: (number | undefined)[] = [];
    const stopWatching = watchReading(() => seen.push(recordingNow()));
    await playWord(ROJ);
    finish(mockSounds[0]);
    stopWatching();
    await playWord(AV);
    expect(seen).toEqual([ROJ, undefined]);
  });
});
