/** Profile: the order of its sections, its dialogs, the reminder switch, the learner's own file, and the links. */
import React from 'react';
import { Alert, Keyboard, Linking, Modal, Platform, Switch, Text, TextInput } from 'react-native';
import { readFileSync } from 'fs';
import { join } from 'path';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import { ThemeContext } from '../src/theme/themeContext';
import { DAILY_GOAL_OPTIONS, lightColors } from '../src/theme';
import { contrastRatio, solidPair } from '../src/theme/contrast';
import { LanguageProvider } from '../src/i18n/LanguageProvider';
import { STRINGS } from '../src/i18n/strings';
import { trackSwitchMessage } from '../src/i18n/content';
import { Lang } from '../src/i18n/types';
import { CONTACT_EMAIL, CREDITS, PRIVACY_POLICY_URL } from '../src/data/about';
import { ALL_BADGES } from '../src/data/badges';
import { CKB_VOCABULARY } from '../src/data/ckb/vocabulary';
import { SPEAKERS } from '../src/data/recordings';
import { DICTIONARIES, resolveHeadword } from '../src/data/sources';
import { getTrack } from '../src/data/tracks';
import { useProgressStore } from '../src/stores/progressStore';
import { useSettingsStore } from '../src/stores/settingsStore';
import { confirmAction, confirmDestructive } from '../src/utils/confirm';
import { haptics } from '../src/utils/haptics';
import { requestNotificationPermission } from '../src/utils/notifications';
import { WORD_AUDIO } from '../src/utils/wordAudioFiles';
import { featuredBadges } from '../src/components/profile/BadgesSection';
import { backupFileName } from '../src/components/profile/progressFile';
import ProfileScreen from '../src/screens/ProfileScreen';

const mockFiles: Record<string, string> = {};
let mockSize: number | null = null;

jest.mock('react-native-reanimated', () => jest.requireActual('react-native-reanimated/mock'));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: jest.requireActual('react-native').View }));
jest.mock('expo-application', () => ({ nativeApplicationVersion: '9.8.7' }));
jest.mock('expo-sharing', () => ({ isAvailableAsync: jest.fn(async () => true), shareAsync: jest.fn(async () => {}) }));
jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));
jest.mock('expo-file-system', () => {
  class File {
    uri: string;
    constructor(...parts: (string | { uri: string })[]) { this.uri = parts.map((p) => (typeof p === 'string' ? p : p.uri)).join('/'); }
    get name() { return this.uri.split('/').pop(); }
    get size() { return mockSize ?? mockFiles[this.uri].length; }
    create() { mockFiles[this.uri] = ''; }
    write(text: string) { mockFiles[this.uri] = text; }
    async text() {
      if (!(this.uri in mockFiles)) throw new Error('no such file');
      return mockFiles[this.uri];
    }
    delete() {
      if (!(this.uri in mockFiles)) throw new Error('no such file');
      delete mockFiles[this.uri];
    }
  }
  const cache = {
    uri: 'file:///cache',
    list: () => Object.keys(mockFiles).filter((uri) => uri.startsWith('file:///cache/')).map((uri) => new File(uri)),
  };
  return { File, Paths: { cache } };
});
jest.mock('../src/utils/haptics', () => ({
  haptics: { light: jest.fn(), medium: jest.fn(), selection: jest.fn(), success: jest.fn(), error: jest.fn() },
}));
jest.mock('../src/utils/notifications', () => ({
  hasNotificationPermission: jest.fn(async () => true),
  requestNotificationPermission: jest.fn(async () => true),
  scheduleDailyReminder: jest.fn(async () => {}),
  cancelDailyReminder: jest.fn(async () => {}),
}));

interface Node {
  props: Record<string, any>;
  type: unknown;
  parent: Node | null;
  findAll: (test: (n: Node) => boolean) => Node[];
}
interface Rendered {
  root: Node;
  unmount: () => void;
}
// react-test-renderer ships without types; this is the part of it used here.
const { act, create } = jest.requireActual<{
  act: (run: () => unknown) => Promise<void>;
  create: (el: React.ReactElement) => Rendered;
}>('react-test-renderer');

const { en, tr } = STRINGS;
const Stack = createNativeStackNavigator();
const nav = createNavigationContainerRef<any>();
const Nothing = () => null;
const progress = () => useProgressStore.getState();
const settings = () => useSettingsStore.getState();
const theme = { colors: lightColors, scheme: 'light' as const, mode: 'light' as const, setMode: () => {}, hydrated: true };
const metrics = { frame: { x: 0, y: 0, width: 360, height: 640 }, insets: { top: 24, bottom: 48, left: 0, right: 0 } };

let r: Rendered;
let alert: jest.SpyInstance;
let openURL: jest.SpyInstance;

async function open(lang: Lang = 'en') {
  await AsyncStorage.setItem('@ferbun_lang', lang);
  await act(async () => {
    r = create(
      <SafeAreaProvider initialMetrics={metrics}>
        <ThemeContext.Provider value={theme}>
          <LanguageProvider>
            <NavigationContainer ref={nav}>
              <Stack.Navigator initialRouteName="Profile">
                <Stack.Screen name="Home" component={Nothing} />
                <Stack.Screen name="Profile" component={ProfileScreen} />
              </Stack.Navigator>
            </NavigationContainer>
          </LanguageProvider>
        </ThemeContext.Provider>
      </SafeAreaProvider>,
    );
  });
}

const plain = (children: unknown): string =>
  [children].flat(Infinity).map((x: any) => (x == null || typeof x === 'boolean' ? '' : x?.props ? plain(x.props.children) : String(x))).join('');
const texts = () => r.root.findAll((n) => n.type === Text).map((n) => plain(n.props.children));
const labels = () => r.root.findAll((n) => typeof n.props.accessibilityLabel === 'string').map((n) => n.props.accessibilityLabel);

/** What a screen reader says for a pressable: its label, or else the text inside it. */
const nameOf = (n: Node) =>
  n.props.accessibilityLabel ?? n.findAll((x) => x.type === Text).map((x) => plain(x.props.children)).join(' ');
const controls = (label: string | RegExp) =>
  r.root.findAll((n) =>
    typeof n.props.onPress === 'function' && n.props.accessibilityRole !== undefined &&
    (typeof label === 'string' ? nameOf(n) === label : label.test(nameOf(n))));
const press = async (label: string | RegExp) => {
  const [control] = controls(label);
  if (!control) throw new Error(`No control labelled "${label}"`);
  await act(async () => control.props.onPress());
};
/** Run a button of the last system alert. */
const answerAlert = async (label: string) => {
  const [, , buttons] = alert.mock.calls[alert.mock.calls.length - 1];
  await act(async () => { await buttons.find((b: any) => b.text === label).onPress(); });
};
const lastNotice = () => alert.mock.calls[alert.mock.calls.length - 1].slice(0, 2);
/** Rows that open a system sheet ignore a second tap for a moment. */
const later = (minutes = 1) => jest.spyOn(Date, 'now').mockReturnValue(new Date().getTime() + minutes * 60_000);

const pickFile = (content: string | null) => {
  if (content === null) {
    jest.mocked(DocumentPicker.getDocumentAsync).mockResolvedValueOnce({ canceled: true, assets: null });
    return;
  }
  mockFiles['file:///picked.json'] = content;
  jest.mocked(DocumentPicker.getDocumentAsync).mockResolvedValueOnce({
    canceled: false, assets: [{ uri: 'file:///picked.json', name: 'picked.json', lastModified: 0 }],
  } as any);
};

const os = Platform.OS;
beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
  jest.mocked(requestNotificationPermission).mockResolvedValue(true);
  Object.keys(mockFiles).forEach((k) => delete mockFiles[k]);
  mockSize = null;
  await progress().resetProgress();
  progress().setActiveTrack('kmr');
  useSettingsStore.setState({ notificationsEnabled: false, remindersWanted: false, reminderHour: 18, dailyGoalXp: 30, cardDirection: 'ku_to_tr_en', hydrated: true });
  alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(async () => {
  await act(async () => { r?.unmount(); });
  (Platform as any).OS = os;
  jest.restoreAllMocks();
});

describe('the page', () => {
  it('goes from who you are to help, one section after the other', async () => {
    await open();
    const headings = r.root.findAll((n) => n.type === Text && n.props.accessibilityRole === 'header').map((n) => plain(n.props.children));
    expect(headings).toEqual([
      en.profile.srsTitle, en.badges.title, en.profile.learningSettings, en.profile.appSettings, en.profile.yourData, en.about.title,
    ]);
  });

  it('says the level once, and the best streak next to what comes after it', async () => {
    useProgressStore.setState({ totalXp: 230, currentLevel: 3, streakCount: 4, bestStreak: 9 });
    await open();
    expect(texts().filter((x) => /\bLevel 3\b/.test(x))).toEqual(['Level 3']);
    expect(texts()).toEqual(expect.arrayContaining(['30 / 100 XP', en.profile.bestStreak(9), en.profile.nextTier(3, en.profile.tiers.campfire)]));
    expect(labels()).toContain(en.profile.statXpA11y('230'));
  });

  it('has no next streak level above the last one', async () => {
    useProgressStore.setState({ streakCount: 40, bestStreak: 40 });
    await open();
    expect(texts()).toContain(en.profile.tiers.newrozFire);
    expect(texts().some((x) => /more days? to/.test(x))).toBe(false);
  });

  it('is Turkish throughout in the Turkish interface', async () => {
    await open('tr');
    expect(texts()).toEqual(expect.arrayContaining(['Kurmancca', 'Soranca', '%0', tr.profile.yourData, tr.about.title]));
    expect(labels()).toContain(tr.track.optionA11y('Kurmancî', 'Kurmancca'));
    await press(tr.profile.editProfileA11y);
    expect(labels()).toContain(tr.profile.colorA11y(tr.profile.colorNames.flagRed));
    const english = Object.values(en.profile.colorNames).filter((name) => !Object.values(tr.profile.colorNames).includes(name));
    expect(labels().filter((l) => english.some((name) => l.includes(name)))).toEqual([]);
  });
});

describe('badges', () => {
  const cards = () => ALL_BADGES.filter((b) => labels().some((l) => l.startsWith(b.nameEn)));

  it('shows a first row with progress, and all of them on request', async () => {
    await open();
    expect(texts()).toContain(en.badges.progress(0, ALL_BADGES.length));
    expect(cards()).toHaveLength(3);
    await press(en.badges.showAll(ALL_BADGES.length));
    expect(cards()).toHaveLength(ALL_BADGES.length);
    expect(controls(en.badges.showFewer)[0].props.accessibilityState).toEqual({ expanded: true });
    await press(en.badges.showFewer);
    expect(cards()).toHaveLength(3);
  });

  it('regression: is one stop each for a screen reader, the bar of a locked one included', async () => {
    await open();
    await press(en.badges.showAll(ALL_BADGES.length));
    const spoken = (n: Node) => typeof n.type === 'string' && n.props.accessible === true;
    const hidden = (n: Node) => n.props.importantForAccessibility === 'no-hide-descendants' && n.props.accessibilityElementsHidden === true;
    const stops: string[] = [];
    r.root.findAll(spoken).forEach((n) => {
      for (let p = n.parent; p && !hidden(p); p = p.parent) {
        if (spoken(p)) stops.push(`${p.props.accessibilityLabel} > ${n.props.accessibilityLabel}`);
      }
    });
    expect(stops).toEqual([]);
    expect(labels().some((l) => l.includes(en.badges.towardA11y(0, 10)))).toBe(true);
  });

  it('leads with the badge won last, then the ones closest to being won', () => {
    const badge = (id: string, current: number, target: number, earned = false) => ({ def: { id } as any, earned, current, target });
    const all = [badge('a', 10, 10, true), badge('b', 1, 10), badge('c', 9, 10), badge('d', 3, 3, true), badge('e', 5, 10)];
    const ids = (earned: string[]) => featuredBadges(all, earned).map((b) => b.def.id);
    expect(ids(['a', 'd'])).toEqual(['d', 'c', 'e']);
    expect(ids([])).toEqual(['c', 'e', 'b']);
  });
});

describe('dialogs', () => {
  /** Whether something around a control swallows it for VoiceOver. */
  const swallowed = (n: Node) => {
    for (let p = n.parent; p && p.type !== Modal; p = p.parent) {
      if (typeof p.type === 'string' && p.props.accessible === true && p.props.accessibilityRole !== n.props.accessibilityRole) return true;
    }
    return false;
  };

  it('regression: keep every control of the edit dialog within reach of VoiceOver', async () => {
    await open();
    await press(en.profile.editProfileA11y);
    for (const label of [en.common.cancel, en.common.save, en.profile.colorA11y(en.profile.colorNames.cedar)]) {
      expect(controls(label).length).toBeGreaterThan(0);
      expect(controls(label).some(swallowed)).toBe(false);
    }
    const [field] = r.root.findAll((n) => n.type === TextInput);
    expect(field.props.accessibilityLabel).toBe(en.profile.namePlaceholder);
    expect(swallowed(field)).toBe(false);
    expect(r.root.findAll((n) => n.props.accessibilityViewIsModal === true).length).toBeGreaterThan(0);
  });

  it('save the name, the symbol and the colour, with a label that can be read on Sun Gold', async () => {
    await open();
    await press(en.profile.editProfileA11y);
    const [field] = r.root.findAll((n) => n.type === TextInput);
    await act(async () => field.props.onChangeText('  Rojda '));
    await press(new RegExp(en.profile.symbolNames.tulip));
    await press(en.profile.colorA11y(en.profile.colorNames.sunGold));
    const { fill, on } = solidPair('#F5C518');
    expect(contrastRatio(fill, on)).toBeGreaterThanOrEqual(4.5);
    const [label] = r.root.findAll((n) => n.type === Text && plain(n.props.children) === en.common.save);
    expect([label.props.style].flat(Infinity)).toContainEqual({ color: on });
    await press(en.common.save);
    expect(progress()).toMatchObject({ displayName: 'Rojda', avatarIcon: 'flower', avatarColor: '#F5C518' });
    expect(r.root.findAll((n) => n.type === TextInput)).toHaveLength(0);
  });

  it('keep an edit when the tap outside only closes the keyboard', async () => {
    const keyboard = jest.spyOn(Keyboard, 'isVisible').mockReturnValue(true);
    const dismiss = jest.spyOn(Keyboard, 'dismiss').mockImplementation(() => {});
    await open();
    await press(en.profile.editProfileA11y);
    const tapOutside = async () => {
      const [backdrop] = r.root.findAll((n) => typeof n.props.onPress === 'function' && n.props.importantForAccessibility === 'no-hide-descendants');
      await act(async () => backdrop.props.onPress());
    };
    await tapOutside();
    expect(dismiss).toHaveBeenCalled();
    expect(r.root.findAll((n) => n.type === TextInput)).toHaveLength(1);
    keyboard.mockReturnValue(false);
    await tapOutside();
    expect(r.root.findAll((n) => n.type === TextInput)).toHaveLength(0);
  });

  it('say what Sorani really holds before switching to it', async () => {
    const ckb = getTrack('ckb');
    const sorani = `${en.track.optionA11y(ckb.endonym, 'Sorani')}, ${en.track.inProgress}`;
    await open();
    await press(sorani);
    expect(texts()).toContain(trackSwitchMessage(ckb, en));
    expect(progress().activeTrack).toBe('kmr');
    await press(en.common.cancel);
    expect(progress().activeTrack).toBe('kmr');
    await press(sorani);
    await press(en.track.switchConfirm);
    expect(progress().activeTrack).toBe('ckb');
  });
});

describe('settings', () => {
  it('offers every daily goal', async () => {
    await open();
    expect(DAILY_GOAL_OPTIONS.filter((xp) => controls(`${xp} XP`).length === 0)).toEqual([]);
    const other = DAILY_GOAL_OPTIONS.find((xp) => xp !== settings().dailyGoalXp)!;
    await press(`${other} XP`);
    expect(settings().dailyGoalXp).toBe(other);
    expect(controls(`${other} XP`)[0].props.accessibilityState).toEqual({ selected: true });
  });

  it('switches as a row, and says so', async () => {
    await open();
    const [row] = controls(en.profile.prefSoundEffects);
    expect(row.props).toMatchObject({ accessibilityRole: 'switch', accessibilityState: { checked: true } });
    await press(en.profile.prefSoundEffects);
    expect(settings().soundEffectsEnabled).toBe(false);
    expect(r.root.findAll((n) => n.type === Switch).length).toBeGreaterThan(0);
    await press(en.profile.prefSoundEffects);
  });

  it('turns the reminder on and offers its time', async () => {
    await open();
    expect(texts()).not.toContain(en.reminders.reminderTime);
    await press(new RegExp(en.reminders.remindersLabel));
    expect(settings().notificationsEnabled).toBe(true);
    expect(texts()).toContain(en.reminders.reminderTime);
    expect(alert).not.toHaveBeenCalled();
  });

  it('leads to the system settings when notifications are blocked, and says so next to the switch', async () => {
    jest.mocked(requestNotificationPermission).mockResolvedValue(false);
    const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
    await open();
    await press(new RegExp(en.reminders.remindersLabel));
    expect(settings()).toMatchObject({ notificationsEnabled: false, remindersWanted: true });
    expect(texts()).toContain(en.reminders.blocked);
    expect(alert).toHaveBeenCalledWith(en.reminders.permTitle, en.reminders.permMessage, expect.any(Array), { cancelable: true });
    await answerAlert(en.reminders.openSettings);
    expect(openSettings).toHaveBeenCalledTimes(1);
  });
});

describe('the backup file', () => {
  const path = () => `file:///cache/${backupFileName()}`;

  it('is named after the local day', () => {
    expect(backupFileName(new Date(2026, 0, 5, 0, 10))).toBe('ferbun-2026-01-05.json');
  });

  it('is written and handed to the share sheet, and brings everything back', async () => {
    useProgressStore.setState({ displayName: 'Şîlan', totalXp: 120, currentLevel: 2 });
    await open();
    await press(new RegExp(en.storage.saveFile));
    expect(Sharing.shareAsync).toHaveBeenCalledWith(path(), expect.objectContaining({ mimeType: 'application/json' }));
    const saved = mockFiles[path()];
    expect(saved).toMatch(/^[\x00-\x7F]+$/);
    expect(alert).not.toHaveBeenCalled();

    await act(async () => { await progress().resetProgress(); });
    pickFile(saved);
    later();
    await press(new RegExp(en.storage.restoreFile));
    const [title, message, buttons, options] = alert.mock.calls[0];
    expect(title).toBe(en.storage.importTitle);
    expect(message).toContain(en.storage.importMessage(0, 0, 0));
    expect(message).toContain(String(new Date().getFullYear()));
    expect(buttons[0]).toEqual({ text: en.common.cancel, style: 'cancel' });
    expect(options).toEqual({ cancelable: true });
    expect(progress().totalXp).toBe(0);
    await answerAlert(en.storage.importConfirm);
    expect(progress()).toMatchObject({ displayName: 'Şîlan', totalXp: 120 });
    expect(lastNotice()).toEqual([en.storage.importDoneTitle, en.storage.importDoneMessage]);
  });

  it('asks for one share sheet however often the row is tapped', async () => {
    await open();
    await press(new RegExp(en.storage.saveFile));
    await press(new RegExp(en.storage.saveFile));
    expect(Sharing.shareAsync).toHaveBeenCalledTimes(1);
    later();
    await press(new RegExp(en.storage.saveFile));
    expect(Sharing.shareAsync).toHaveBeenCalledTimes(2);
  });

  it('regression: leaves no older backup and no copy of a picked file on the phone', async () => {
    const older = 'file:///cache/ferbun-2026-01-05.json';
    const foreign = 'file:///cache/ferbun-photo.json';
    mockFiles[older] = mockFiles[foreign] = '{}';
    await open();
    await press(new RegExp(en.storage.saveFile));
    expect(Object.keys(mockFiles).sort()).toEqual([path(), foreign].sort());

    for (const [i, content] of [progress().exportProgress(), 'not json at all'].entries()) {
      pickFile(content);
      later(i + 1);
      await press(new RegExp(en.storage.restoreFile));
      expect(alert).toHaveBeenCalledTimes(i + 1);
      expect(mockFiles).not.toHaveProperty(['file:///picked.json']);
    }
  });

  it('says so when it could not be made', async () => {
    jest.mocked(Sharing.shareAsync).mockRejectedValueOnce(new Error('no space'));
    await open();
    await press(new RegExp(en.storage.saveFile));
    expect(lastNotice()).toEqual([en.storage.saveFailedTitle, en.storage.saveFailedMessage]);
    expect(haptics.error).toHaveBeenCalledTimes(1);
  });

  it('changes nothing when the learner picks no file', async () => {
    await open();
    pickFile(null);
    await press(new RegExp(en.storage.restoreFile));
    expect(alert).not.toHaveBeenCalled();
  });

  const file = (patch: object) => JSON.stringify({ ...JSON.parse(progress().exportProgress()), ...patch });
  it.each([
    ['unreadable', (): string => 'not json at all'],
    ['not_progress', (): string => '{"hello":1}'],
    ['newer_version', (): string => file({ version: 999 })],
  ] as const)('explains a file that is %s', async (reason, content) => {
    await open('tr');
    pickFile(content());
    await press(new RegExp(tr.storage.restoreFile));
    expect(lastNotice()).toEqual([tr.storage.importFailedTitle, tr.storage.importFailed[reason]]);
  });

  it('does not read a huge file, and survives one that cannot be opened', async () => {
    await open();
    pickFile(progress().exportProgress());
    mockSize = 50_000_000;
    await press(new RegExp(en.storage.restoreFile));
    expect(lastNotice()[1]).toBe(en.storage.importFailed.not_progress);
    mockSize = 10;
    pickFile('x');
    delete mockFiles['file:///picked.json'];
    later();
    await press(new RegExp(en.storage.restoreFile));
    expect(lastNotice()[1]).toBe(en.storage.importFailed.unreadable);
  });

  it('says so when the phone could not store what was in it', async () => {
    const { importProgress } = progress();
    useProgressStore.setState({ importProgress: async () => ({ ok: false, reason: 'not_saved' }) });
    await open();
    pickFile(progress().exportProgress());
    await press(new RegExp(en.storage.restoreFile));
    await answerAlert(en.storage.importConfirm);
    expect(lastNotice()).toEqual([en.storage.importFailedTitle, en.storage.importFailed.not_saved]);
    expect(haptics.success).not.toHaveBeenCalled();
    await act(async () => { useProgressStore.setState({ importProgress }); });
  });

  it('is not offered on the web, where there is no file system', async () => {
    (Platform as any).OS = 'web';
    await open();
    expect(controls(new RegExp(en.storage.saveFile))).toHaveLength(0);
    expect(controls(new RegExp(en.storage.restoreFile))).toHaveLength(0);
    expect(controls(new RegExp(en.reminders.remindersLabel))).toHaveLength(0);
    expect(controls(en.profile.reset).length).toBeGreaterThan(0);
  });
});

describe('the reset', () => {
  it('goes Home only when everything is really gone', async () => {
    useProgressStore.setState({ totalXp: 50 });
    await open();
    await press(en.profile.reset);
    expect(alert.mock.calls[0].slice(0, 2)).toEqual([en.profile.resetTitle, en.profile.resetMessage]);
    await answerAlert(en.profile.resetConfirm);
    expect(progress().totalXp).toBe(0);
    expect(haptics.success).toHaveBeenCalledTimes(1);
    expect(nav.getCurrentRoute()?.name).toBe('Home');
  });

  it('regression: takes the backup file with the name in it along, but only when the rest is gone', async () => {
    const { resetProgress } = progress();
    const file = `file:///cache/${backupFileName()}`;
    useProgressStore.setState({ displayName: 'Rojda', resetProgress: async () => false });
    await open();
    await press(new RegExp(en.storage.saveFile));
    expect(mockFiles[file]).toContain('Rojda');
    await press(en.profile.reset);
    await answerAlert(en.profile.resetConfirm);
    expect(mockFiles).toHaveProperty([file]);

    await act(async () => { useProgressStore.setState({ resetProgress }); });
    await press(en.profile.reset);
    await answerAlert(en.profile.resetConfirm);
    expect(progress().displayName).toBe('');
    expect(mockFiles).toEqual({});
  });

  it('regression: does not report a success it did not have', async () => {
    const { resetProgress } = progress();
    useProgressStore.setState({ resetProgress: async () => false });
    await open();
    await press(en.profile.reset);
    await answerAlert(en.profile.resetConfirm);
    await act(async () => { useProgressStore.setState({ resetProgress }); });
    expect(haptics.success).not.toHaveBeenCalled();
    expect(lastNotice()).toEqual([en.profile.resetFailedTitle, en.profile.resetFailedMessage]);
    expect(nav.getCurrentRoute()?.name).toBe('Profile');
  });
});

describe('the reset of one variety', () => {
  const rowFor = (name: string) => `${en.profile.resetTrack(name)}. ${en.profile.resetTrackSub}`;

  it('is offered for the varieties that were started', async () => {
    await open();
    expect(controls(rowFor('Kurmanji'))).toEqual([]);
    expect(controls(rowFor('Sorani'))).toEqual([]);
    await act(async () => { progress().noteMissedWords(['silav']); });
    expect(controls(rowFor('Kurmanji')).length).toBeGreaterThan(0);
    expect(controls(rowFor('Sorani'))).toEqual([]);
    await act(async () => { progress().setActiveTrack('ckb'); });
    expect(controls(rowFor('Kurmanji')).length).toBeGreaterThan(0);
  });

  it('says what goes and what stays, does it, and says so', async () => {
    progress().completeLesson('l1_1', 100, 15, 0);
    progress().setActiveTrack('ckb');
    progress().completeLesson('ckb-l1_1', 100, 15, 0);
    await open();
    await press(new RegExp(en.storage.saveFile));
    expect(Object.keys(mockFiles)).toHaveLength(1);
    await press(rowFor('Kurmanji'));
    expect(lastNotice()).toEqual([en.profile.resetTrackTitle('Kurmanji'), en.profile.resetTrackMessage('Kurmanji', 'Sorani')]);
    expect(progress().inactiveTracks.kmr?.lessonProgress).toHaveProperty('l1_1');
    await answerAlert(en.profile.resetConfirm);
    expect(progress().inactiveTracks.kmr?.lessonProgress).toEqual({});
    expect(progress()).toMatchObject({ activeTrack: 'ckb', totalXp: 30, lessonProgress: { 'ckb-l1_1': { completed: true } } });
    expect(lastNotice()).toEqual([en.profile.resetTrackDoneTitle('Kurmanji'), en.profile.resetTrackDoneMessage]);
    expect(mockFiles).toEqual({});
    expect(controls(rowFor('Kurmanji'))).toEqual([]);
    expect(controls(rowFor('Sorani')).length).toBeGreaterThan(0);
  });

  it('does not report a success it did not have', async () => {
    progress().completeLesson('l1_1', 100, 15, 0);
    const { resetTrack } = progress();
    useProgressStore.setState({ resetTrack: async () => false });
    await open();
    await press(rowFor('Kurmanji'));
    await answerAlert(en.profile.resetConfirm);
    await act(async () => { useProgressStore.setState({ resetTrack }); });
    expect(haptics.success).not.toHaveBeenCalled();
    expect(lastNotice()).toEqual([en.profile.resetFailedTitle, en.profile.resetFailedMessage]);
  });
});

describe('help and about', () => {
  const body = (url: string) => decodeURIComponent(url.split('&body=')[1]);

  it('writes to the address in the privacy policy, with what is needed and nothing personal', async () => {
    const policy = readFileSync(join(__dirname, '..', 'docs', 'privacy-policy.html'), 'utf8');
    expect(policy).toContain(`mailto:${CONTACT_EMAIL}`);
    useProgressStore.setState({ displayName: 'Rojda' });
    await open('tr');
    await press(new RegExp(tr.about.report));
    const url: string = openURL.mock.calls[0][0];
    expect(url.startsWith(`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(tr.about.mailSubject)}&body=`)).toBe(true);
    expect(body(url)).toBe(`${tr.about.mailPrompt}\n\n\n\n${tr.about.mailDetails('9.8.7', 'Kurmancca', 'Türkçe')}`.replace(/\n/g, '\r\n'));
    expect(body(url)).not.toContain('Rojda');
    await press(new RegExp(tr.about.contact));
    expect(body(openURL.mock.calls[1][0])).toContain('9.8.7');
  });

  it('shows the address when no mail app opens, and the link when no browser does', async () => {
    openURL.mockRejectedValue(new Error('nothing to open it'));
    await open();
    await press(new RegExp(en.about.contact));
    expect(lastNotice()).toEqual([en.about.mailFailedTitle, en.about.mailFailedMessage(CONTACT_EMAIL)]);
    await press(new RegExp(en.about.privacy));
    expect(openURL).toHaveBeenLastCalledWith(PRIVACY_POLICY_URL);
    expect(lastNotice()).toEqual([en.about.linkFailedTitle, en.about.linkFailedMessage(PRIVACY_POLICY_URL)]);
  });

  it('names the sources and the version', async () => {
    await open();
    expect(texts()).toContain(en.about.version('9.8.7'));
    expect(texts()).not.toContain(CREDITS[0].title);
    await press(new RegExp(en.about.sources));
    expect(texts()).toEqual(expect.arrayContaining(CREDITS.flatMap((c) => [c.title, c.use.en])));
  });

  it('names everyone who reads the words, with a link to the licence', async () => {
    await open();
    await press(new RegExp(en.about.sources));
    const people = Object.values(SPEAKERS);
    expect(texts()).toEqual(expect.arrayContaining([en.about.speakers, en.about.speakersNote, ...people.map((p) => p.name)]));
    for (const { name, licence, licenceUrl } of people) {
      await press(en.about.speakerLicenceA11y(name, licence));
      expect(openURL).toHaveBeenLastCalledWith(licenceUrl);
    }
    // Together they read every clip once.
    const counts = texts().map((line) => /^(\d+) Kurmanji words$/.exec(line)).filter(Boolean).map((m) => Number(m![1]));
    expect(counts.reduce((a, b) => a + b, 0)).toBe(Object.keys(WORD_AUDIO).length);
  });

  it('regression: credits every dictionary a taught word is taken from', () => {
    const cited = new Set(CKB_VOCABULARY.flatMap((v) => v.dict ?? []).map((ref) => {
      const found = resolveHeadword(ref);
      if (!found.ok) throw new Error(found.reason);
      return found.dictionary.id;
    }));
    expect(cited.size).toBeGreaterThan(1);
    const credited = CREDITS.map((c) => c.title);
    // Wiktionary is credited once for both varieties.
    expect([...cited].map((id) => (id === 'WIKT' ? 'Wiktionary' : DICTIONARIES[id].title)).filter((title) => !credited.includes(title))).toEqual([]);
    expect(new Set(credited).size).toBe(credited.length);
    expect(CREDITS.find((c) => c.title === DICTIONARIES.WE66.title)?.author).toBe('Taufiq Wahby, C. J. Edmonds');
  });
});

describe('system alerts', () => {
  it.each([['confirmDestructive', confirmDestructive], ['confirmAction', confirmAction]])(
    'regression: %s closes with the back button, which runs nothing', (_, ask) => {
      const onConfirm = jest.fn();
      ask({ title: 'T', message: 'M', cancelText: 'No', confirmText: 'Yes', onConfirm });
      const [, , buttons, options] = alert.mock.calls[0];
      expect(options).toEqual({ cancelable: true });
      expect(buttons[0]).toEqual({ text: 'No', style: 'cancel' });
      expect(onConfirm).not.toHaveBeenCalled();
      buttons[1].onPress();
      expect(onConfirm).toHaveBeenCalledTimes(1);
    });
});
