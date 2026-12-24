/** UI sounds: silent switch and other apps' music are respected, and nothing is loaded twice. */
type MockPlayer = { currentTime: number; play: jest.Mock; pause: jest.Mock; seekTo: jest.Mock; remove: jest.Mock; release: jest.Mock; unsubscribe: jest.Mock; report: (status: object) => void };
const mockPlayers: MockPlayer[] = [];
const mockCalls: string[] = [];

jest.mock('expo-audio', () => ({
  setAudioModeAsync: jest.fn(async (mode: { playsInSilentMode: boolean }) => { mockCalls.push(mode.playsInSilentMode ? 'aloud' : 'quiet'); }),
  createAudioPlayer: jest.fn(() => {
    const player: MockPlayer & { addListener: jest.Mock } = {
      currentTime: 0,
      play: jest.fn(() => { mockCalls.push('play'); }),
      pause: jest.fn(),
      seekTo: jest.fn(async () => { mockCalls.push('seek'); }),
      remove: jest.fn(),
      release: jest.fn(),
      unsubscribe: jest.fn(),
      report: () => {},
      addListener: jest.fn((_event: string, listener: (status: object) => void) => {
        player.report = listener;
        return { remove: player.unsubscribe };
      }),
    };
    mockPlayers.push(player);
    return player;
  }),
}));

import { AppState } from 'react-native';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { useSettingsStore } from '../src/stores/settingsStore';
import { playSound, playWord, preloadSounds, stopWord, unloadSounds } from '../src/utils/sounds';

beforeEach(async () => {
  await unloadSounds();
  mockPlayers.length = 0;
  mockCalls.length = 0;
  jest.clearAllMocks();
  useSettingsStore.setState({ soundEffectsEnabled: true });
});
afterEach(() => jest.restoreAllMocks());

it('stays quiet in silent mode, leaves other audio playing and never records', async () => {
  await preloadSounds();
  expect(setAudioModeAsync).toHaveBeenCalledWith({
    playsInSilentMode: false,
    interruptionMode: 'mixWithOthers',
    shouldPlayInBackground: false,
    allowsRecording: false,
  });
});

it('loads each sound once, and plays from the preloaded player', async () => {
  await preloadSounds();
  await preloadSounds();
  expect(createAudioPlayer).toHaveBeenCalledTimes(4);
  await playSound('correct');
  expect(createAudioPlayer).toHaveBeenCalledTimes(4);
  expect(mockCalls).toEqual(['quiet', 'quiet', 'play']);
});

it('rewinds a sound that has played before', async () => {
  await playSound('click'); // not preloaded: loaded on demand
  mockPlayers[0].currentTime = 0.2;
  await playSound('click');
  expect(mockPlayers).toHaveLength(1);
  expect(mockCalls).toEqual(['play', 'seek', 'play']);
  expect(mockPlayers[0].seekTo).toHaveBeenCalledWith(0);
});

it('plays nothing when sounds are switched off', async () => {
  useSettingsStore.setState({ soundEffectsEnabled: false });
  await playSound('wrong');
  expect(createAudioPlayer).not.toHaveBeenCalled();
});

it('a sound that fails never reaches the screen that asked for it', async () => {
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  jest.mocked(createAudioPlayer).mockImplementationOnce(() => { throw new Error('no audio'); });
  await expect(playSound('success')).resolves.toBeUndefined();
  jest.mocked(setAudioModeAsync).mockRejectedValueOnce(new Error('no audio'));
  await expect(preloadSounds()).resolves.toBeUndefined();
});

describe('reading a word', () => {
  const ROJ = 101;
  const AV = 102;
  const finish = (player: MockPlayer) => player.report({ didJustFinish: true });

  it('is heard in silent mode, and the switch is honoured again after it', async () => {
    await playWord(ROJ);
    expect(createAudioPlayer).toHaveBeenCalledWith(ROJ, { keepAudioSessionActive: true });
    expect(setAudioModeAsync).toHaveBeenLastCalledWith(expect.objectContaining({ interruptionMode: 'mixWithOthers', allowsRecording: false }));
    expect(mockCalls).toEqual(['aloud', 'play']);
    finish(mockPlayers[0]);
    expect(mockCalls).toEqual(['aloud', 'play', 'quiet']);
    expect(mockPlayers[0].remove).toHaveBeenCalledTimes(1);
  });

  it('does not depend on the sound effects setting', async () => {
    useSettingsStore.setState({ soundEffectsEnabled: false });
    await playWord(ROJ);
    expect(mockPlayers[0].play).toHaveBeenCalledTimes(1);
  });

  it('gives way to the next word, and only that one ends the reading', async () => {
    await playWord(ROJ);
    await playWord(AV);
    // Removed alone, the first one would be heard under the second.
    expect(mockPlayers[0].pause).toHaveBeenCalledTimes(1);
    expect(mockPlayers[0].remove).toHaveBeenCalledTimes(1);
    finish(mockPlayers[0]);
    expect(mockCalls).not.toContain('quiet');
    finish(mockPlayers[1]);
    expect(mockCalls.at(-1)).toBe('quiet');
  });

  it('leaves nothing behind: its player is freed and no longer listened to', async () => {
    await playWord(ROJ);
    expect(mockPlayers[0].release).not.toHaveBeenCalled();
    finish(mockPlayers[0]);
    await playWord(AV);
    await playWord(ROJ);
    stopWord();
    expect(mockPlayers.map((p) => [p.unsubscribe, p.remove, p.release].map((fn) => fn.mock.calls.length))).toEqual(Array(3).fill([1, 1, 1]));
  });

  it('stops when it is told to, and a stop meant for another word leaves it alone', async () => {
    await playWord(ROJ);
    stopWord(AV);
    expect(mockPlayers[0].pause).not.toHaveBeenCalled();
    stopWord(ROJ);
    expect(mockPlayers[0].pause).toHaveBeenCalledTimes(1);
    expect(mockCalls.at(-1)).toBe('quiet');
    mockCalls.length = 0;
    stopWord();
    expect(mockCalls).toEqual([]);
  });

  it('is over when the app goes to the background, instead of going on at the return', async () => {
    const listen = jest.spyOn(AppState, 'addEventListener');
    await playWord(ROJ);
    const [, change] = listen.mock.calls.at(-1)!;
    change('inactive');
    expect(mockPlayers[0].pause).not.toHaveBeenCalled();
    change('background');
    expect(mockPlayers[0].release).toHaveBeenCalledTimes(1);
    expect(mockCalls.at(-1)).toBe('quiet');
  });

  it('a feedback sound right after it waits until the silent switch counts again', async () => {
    await playWord(ROJ);
    let restored = () => {};
    jest.mocked(setAudioModeAsync).mockImplementationOnce(() => new Promise<void>((resolve) => { restored = resolve; }));
    stopWord();
    const click = playSound('click');
    await Promise.resolve();
    expect(mockPlayers).toHaveLength(1);
    restored();
    await click;
    expect(mockPlayers[1].play).toHaveBeenCalledTimes(1);
  });

  it('a word that fails late does not stop the one that replaced it', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    let fail = (_: Error) => {};
    jest.mocked(setAudioModeAsync).mockImplementationOnce(() => new Promise<void>((_, reject) => { fail = reject; }));
    const first = playWord(ROJ);
    await playWord(AV);
    fail(new Error('no audio'));
    await first;
    expect(mockPlayers[1].play).toHaveBeenCalledTimes(1);
    expect(mockPlayers[1].pause).not.toHaveBeenCalled();
  });

  it('two quick taps are heard once', async () => {
    await Promise.all([playWord(ROJ), playWord(ROJ)]);
    expect(mockPlayers.map((p) => p.play.mock.calls.length)).toEqual([0, 1]);
  });

  it('has the floor: a feedback sound would come through the silent switch', async () => {
    await playWord(ROJ);
    await playSound('click');
    expect(mockPlayers).toHaveLength(1);
    finish(mockPlayers[0]);
    await playSound('click');
    expect(mockPlayers[1].play).toHaveBeenCalledTimes(1);
  });

  it('ends by itself when its end is never reported', async () => {
    jest.useFakeTimers();
    try {
      await playWord(ROJ);
      jest.advanceTimersByTime(5000);
      expect(mockPlayers[0].remove).toHaveBeenCalledTimes(1);
      expect(mockCalls.at(-1)).toBe('quiet');
    } finally {
      jest.useRealTimers();
    }
  });

  it('a recording that fails never reaches the screen, and leaves the feedback sounds working', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    jest.mocked(createAudioPlayer).mockImplementationOnce(() => { throw new Error('no audio'); });
    await expect(playWord(ROJ)).resolves.toBeUndefined();
    jest.mocked(setAudioModeAsync).mockRejectedValueOnce(new Error('no audio'));
    await expect(playWord(ROJ)).resolves.toBeUndefined();
    expect(mockCalls.at(-1)).toBe('quiet');
    mockPlayers.length = 0;
    await playSound('click');
    expect(mockPlayers[0].play).toHaveBeenCalledTimes(1);
  });
});
