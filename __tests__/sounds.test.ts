/** UI sounds: silent switch and other apps' music are respected, and nothing is loaded twice. */
type MockPlayer = { currentTime: number; play: jest.Mock; seekTo: jest.Mock; remove: jest.Mock };
const mockPlayers: MockPlayer[] = [];
const mockCalls: string[] = [];

jest.mock('expo-audio', () => ({
  setAudioModeAsync: jest.fn(async () => {}),
  createAudioPlayer: jest.fn(() => {
    const player: MockPlayer = {
      currentTime: 0,
      play: jest.fn(() => { mockCalls.push('play'); }),
      seekTo: jest.fn(async () => { mockCalls.push('seek'); }),
      remove: jest.fn(),
    };
    mockPlayers.push(player);
    return player;
  }),
}));

import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { useSettingsStore } from '../src/stores/settingsStore';
import { playSound, preloadSounds, unloadSounds } from '../src/utils/sounds';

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
  expect(mockCalls).toEqual(['play']);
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
