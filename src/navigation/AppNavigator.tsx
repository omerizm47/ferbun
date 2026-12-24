import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, View } from 'react-native';
import {
  CommonActions, DarkTheme, DefaultTheme, InitialState, NavigationContainer, NavigatorScreenParams, StackActions, createNavigationContainerRef,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useOnboardingStore } from '../stores/onboardingStore';
import { useSettingsStore } from '../stores/settingsStore';
import { useProgressStore } from '../stores/progressStore';
import { syncReminders } from '../stores/reminderSync';
import { getTrack } from '../data/tracks';
import { ReminderWord, clearDeliveredReminders, listenForReminderTaps } from '../utils/notifications';
import { nextLesson } from '../utils/unlock';
import { useTheme } from '../theme/ThemeProvider';
import { useLang } from '../i18n/LanguageProvider';
import { useReducedMotion } from '../hooks/useReducedMotion';
import TabBar from '../components/ui/TabBar';
import BrandSplash from '../components/ui/BrandSplash';
import EmptyState from '../components/ui/EmptyState';
import SystemBar from '../components/ui/SystemBar';

import SetupScreen, { SetupExit } from '../screens/SetupScreen';
import HomeScreen from '../screens/HomeScreen';
import VocabScreen from '../screens/VocabScreen';
import StoriesListScreen from '../screens/StoriesListScreen';
import ProfileScreen from '../screens/ProfileScreen';
import LessonScreen from '../screens/LessonScreen';
import FlashcardScreen from '../screens/FlashcardScreen';
import StoryScreen from '../screens/StoryScreen';
import RapidFireScreen from '../screens/RapidFireScreen';
import PlacementScreen from '../screens/PlacementScreen';
import SettingsScreen from '../screens/SettingsScreen';

export type TabParamList = { Home: undefined; Vocab: undefined; Stories: undefined; Profile: undefined };

export type RootStackParamList = {
  MainTabs: NavigatorScreenParams<TabParamList> | undefined;
  /** `resume` when the button that leads here already said that the lesson goes on halfway. */
  Lesson: { lessonId: string; unitId: string; resume?: boolean };
  /** `vocabId` opens the deck at that word. */
  Flashcard: { theme?: string; mode?: 'review' | 'weak'; vocabId?: string };
  Story: { storyId: string };
  RapidFire: undefined;
  Placement: undefined;
  Settings: undefined;
};

const navigationRef = createNavigationContainerRef<RootStackParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();

function MainTabs() {
  return (
    <Tab.Navigator
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Vocab" component={VocabScreen} />
      <Tab.Screen name="Stories" component={StoriesListScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

/** What the app opens on after the first run. It lies on top of the tabs, so going back always leads to them. */
function openingState(to: SetupExit): InitialState | undefined {
  if (to === 'placement') return { routes: [{ name: 'MainTabs' }, { name: 'Placement' }] };
  const { activeTrack, isLessonPassed } = useProgressStore.getState();
  const first = nextLesson(isLessonPassed, getTrack(activeTrack).content.courses);
  return first && { routes: [{ name: 'MainTabs' }, { name: 'Lesson', params: { lessonId: first.lessonId, unitId: first.unitId } }] };
}

/** Show the word a reminder was about, as the first card of its deck. */
function openReminderWord({ vocabId, trackId }: ReminderWord) {
  const word = getTrack(trackId).content.vocabulary.find((w) => w.id === vocabId);
  if (!word) return;
  const params = { theme: word.theme, vocabId };
  const { activeTrack, setActiveTrack } = useProgressStore.getState();
  const current = navigationRef.getCurrentRoute()?.name;
  if (trackId === activeTrack) {
    // A deck keeps one running round, so a second one takes its place.
    navigationRef.dispatch(current === 'Flashcard' ? StackActions.replace('Flashcard', params) : StackActions.push('Flashcard', params));
    return;
  }
  // The open pages belong to the variety being left, so they close. That would
  // break off a lesson, lose a test and book a marathon under the wrong variety,
  // and all of them are worth more than the word.
  if (current === 'Lesson' || current === 'Placement' || current === 'RapidFire') return;
  // The pages close first: a round of cards is saved as it closes, and that has
  // to happen under its own variety.
  navigationRef.dispatch(CommonActions.reset({ index: 1, routes: [{ name: 'MainTabs' }, { name: 'Flashcard', params }] }));
  setActiveTrack(trackId);
}

/** Read what is saved on the device. Also the way to try again after a failure: what was read stays as it is. */
function loadEverything() {
  const onboarding = useOnboardingStore.getState();
  if (onboarding.showOnboarding === null) onboarding.hydrate();
  const settings = useSettingsStore.getState();
  if (!settings.hydrated) settings.loadFromStorage();
  const progress = useProgressStore.getState();
  if (!progress.hydrated) progress.loadFromStorage().then(() => useProgressStore.getState().checkStreakValidity());
}

export default function AppNavigator() {
  const showOnboarding = useOnboardingStore((s) => s.showOnboarding);
  const onboardingError = useOnboardingStore((s) => s.loadError);
  const complete = useOnboardingStore((s) => s.complete);
  const settingsHydrated = useSettingsStore((s) => s.hydrated);
  const progressHydrated = useProgressStore((s) => s.hydrated);
  const progressError = useProgressStore((s) => s.loadError);
  const activeTrack = useProgressStore((s) => s.activeTrack);
  const lastActiveDate = useProgressStore((s) => s.lastActiveDate);
  const { lang, t } = useLang();
  const still = useReducedMotion();
  const { colors: c, scheme } = useTheme();
  /** Where the app opens, when that is not the first tab. */
  const [opening, setOpening] = useState<InitialState | undefined>(undefined);

  // Match React Navigation's scene/window background to the active scheme so the
  // default white background never shows through between screens in dark mode.
  const navTheme = useMemo(() => {
    const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        background: c.wall,
        card: c.wall,
        text: c.ink,
        border: c.line,
        primary: c.ink,
      },
    };
  }, [scheme, c]);

  const langRef = useRef(lang);
  langRef.current = lang;

  // Before any screen can change (and save) progress.
  useEffect(loadEverything, []);

  // On launch, when the bridge language changes (the reminder text is localized),
  // on a track change (the word of the day comes from the active track's corpus, so
  // scheduling before progress has loaded would use the default track) and after the
  // first practice of a day, which makes that day's reminder pointless.
  useEffect(() => {
    if (settingsHydrated && progressHydrated) syncReminders(lang);
  }, [settingsHydrated, progressHydrated, lang, activeTrack, lastActiveDate]);

  // Coming back to the foreground: re-check the streak and top up the reminder queue.
  // Opening the app also answers the reminders that are still on the lock screen.
  useEffect(() => {
    clearDeliveredReminders();
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      clearDeliveredReminders();
      if (!useSettingsStore.getState().hydrated) useSettingsStore.getState().loadFromStorage();
      if (!useProgressStore.getState().hydrated) return;
      useProgressStore.getState().checkStreakValidity();
      syncReminders(langRef.current);
    });
    return () => sub.remove();
  }, []);

  // The tap that started the app arrives before there is anything to navigate.
  const tappedWord = useRef<ReminderWord | null>(null);
  const openTappedWord = useCallback(() => {
    if (!tappedWord.current || !navigationRef.isReady()) return;
    const word = tappedWord.current;
    tappedWord.current = null;
    openReminderWord(word);
  }, []);
  useEffect(() => listenForReminderTaps((word) => {
    tappedWord.current = word;
    openTappedWord();
  }), [openTappedWord]);

  if (onboardingError || progressError) {
    return (
      <View style={{ flex: 1, backgroundColor: c.wall }}>
        <SystemBar />
        <EmptyState title={t.trouble.loadTitle} message={t.trouble.loadMessage} actionLabel={t.common.retry} onAction={loadEverything} />
      </View>
    );
  }

  if (showOnboarding === null || !progressHydrated) return <BrandSplash />; // loading

  // Only for new learners. Anyone past the first run keeps the language and
  // variety they have, and changes them in Settings. The last answer leads
  // straight into a lesson or into the test.
  if (showOnboarding) {
    return <SetupScreen onComplete={(to) => { setOpening(openingState(to)); complete(); }} />;
  }

  // A round of practice rises over the page and is closed with its X. No swipe
  // leaves it: on iOS the back gesture would compete with swiping a card.
  const round = { animation: still ? 'fade' : 'slide_from_bottom', gestureEnabled: false } as const;

  return (
    <NavigationContainer ref={navigationRef} theme={navTheme} initialState={opening} onReady={openTappedWord}>
      <Stack.Navigator screenOptions={{ headerShown: false, animation: still ? 'fade' : 'slide_from_right' }}>
        <Stack.Screen name="MainTabs" component={MainTabs} />
        <Stack.Screen name="Lesson" component={LessonScreen} options={round} />
        <Stack.Screen name="Flashcard" component={FlashcardScreen} options={round} />
        <Stack.Screen name="Story" component={StoryScreen} />
        <Stack.Screen name="RapidFire" component={RapidFireScreen} options={round} />
        <Stack.Screen name="Placement" component={PlacementScreen} options={round} />
        <Stack.Screen name="Settings" component={SettingsScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
