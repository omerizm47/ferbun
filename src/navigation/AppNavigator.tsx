import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import { InitialState, NavigationContainer, NavigatorScreenParams, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useOnboardingStore } from '../stores/onboardingStore';
import { useSettingsStore } from '../stores/settingsStore';
import { useProgressStore } from '../stores/progressStore';
import { scheduleDailyReminder, cancelDailyReminder, hasNotificationPermission } from '../utils/notifications';
import { useTheme } from '../theme/ThemeProvider';
import { useLang } from '../i18n/LanguageProvider';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { getActiveTrackContent } from '../hooks/useTrackContent';
import { nextOn, readLoom } from '../kilim/loom';
import TabBar from '../components/ui/TabBar';
import BrandSplash from '../components/ui/BrandSplash';

import SetupScreen from '../screens/SetupScreen';
import HomeScreen from '../screens/HomeScreen';
import VocabScreen from '../screens/VocabScreen';
import StoriesListScreen from '../screens/StoriesListScreen';
import ProfileScreen from '../screens/ProfileScreen';
import LessonScreen from '../screens/LessonScreen';
import FlashcardScreen from '../screens/FlashcardScreen';
import StoryScreen from '../screens/StoryScreen';
import RapidFireScreen from '../screens/RapidFireScreen';
import SettingsScreen from '../screens/SettingsScreen';

export type TabParamList = { Home: undefined; Vocab: undefined; Stories: undefined; Profile: undefined };

export type RootStackParamList = {
  MainTabs: NavigatorScreenParams<TabParamList> | undefined;
  Lesson: { lessonId: string; unitId: string };
  Flashcard: { theme?: string; mode?: 'review' | 'weak' };
  Story: { storyId: string };
  RapidFire: undefined;
  Settings: undefined;
};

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

export default function AppNavigator() {
  const showOnboarding = useOnboardingStore((s) => s.showOnboarding);
  const hydrate = useOnboardingStore((s) => s.hydrate);
  const complete = useOnboardingStore((s) => s.complete);
  const settingsHydrated = useSettingsStore((s) => s.hydrated);
  const progressHydrated = useProgressStore((s) => s.hydrated);
  const activeTrack = useProgressStore((s) => s.activeTrack);
  const { lang } = useLang();
  const still = useReducedMotion();
  const { colors: c, scheme } = useTheme();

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

  /** Where the app opens, when that is not the first tab. */
  const opening = useRef<InitialState | undefined>(undefined);

  const langRef = useRef(lang);
  langRef.current = lang;

  // Read everything saved on the device exactly once, before any screen can
  // change (and save) progress.
  useEffect(() => {
    hydrate();
    useSettingsStore.getState().loadFromStorage();
    useProgressStore.getState().loadFromStorage().then(() => {
      useProgressStore.getState().checkStreakValidity();
    });
  }, [hydrate]);

  // (Re)arm the rolling daily-reminder queue. If notification permission was
  // revoked in the OS settings meanwhile, the in-app switch is turned off to
  // match instead of pretending reminders are on.
  const syncReminders = useCallback(async () => {
    if (Platform.OS === 'web') return;
    const { notificationsEnabled, reminderHour, setNotificationsEnabled } = useSettingsStore.getState();
    if (!notificationsEnabled) return;
    const permission = await hasNotificationPermission();
    if (permission === null) return; // unknown right now, so keep the user's setting
    if (!permission) {
      setNotificationsEnabled(false);
      await cancelDailyReminder();
      return;
    }
    await scheduleDailyReminder(reminderHour, langRef.current);
  }, []);

  // On launch, when the bridge language changes (the reminder text is localized)
  // and on a track change (the word of the day comes from the active track's
  // corpus, so scheduling before progress has loaded would use the default track).
  useEffect(() => {
    if (settingsHydrated && progressHydrated) syncReminders();
  }, [settingsHydrated, progressHydrated, lang, activeTrack, syncReminders]);

  // Coming back to the foreground: re-check the streak and top up the reminder queue.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      if (!useProgressStore.getState().hydrated) return;
      useProgressStore.getState().checkStreakValidity();
      if (useSettingsStore.getState().hydrated) syncReminders();
    });
    return () => sub.remove();
  }, [syncReminders]);

  if (showOnboarding === null || !progressHydrated) return <BrandSplash />; // loading

  // Only for new learners. Anyone past the first run keeps the language and
  // variety they have, and changes them in Settings. The last button says "Start
  // learning", and means it: setup ends inside the first lesson.
  if (showOnboarding) {
    return (
      <SetupScreen
        onComplete={() => {
          const first = nextOn(readLoom(getActiveTrackContent().courses, useProgressStore.getState().lessonProgress));
          if (first) opening.current = { routes: [{ name: 'MainTabs' }, { name: 'Lesson', params: { lessonId: first.lesson.id, unitId: first.unit.unit.id } }] };
          complete();
        }}
      />
    );
  }

  // A round of practice rises over the page and is closed with its X. No swipe
  // leaves it: on iOS the back gesture would compete with swiping a card.
  const round = { animation: still ? 'fade' : 'slide_from_bottom', gestureEnabled: false } as const;

  return (
    <NavigationContainer theme={navTheme} initialState={opening.current}>
      <Stack.Navigator screenOptions={{ headerShown: false, animation: still ? 'fade' : 'slide_from_right' }}>
        <Stack.Screen name="MainTabs" component={MainTabs} />
        <Stack.Screen name="Lesson" component={LessonScreen} options={round} />
        <Stack.Screen name="Flashcard" component={FlashcardScreen} options={round} />
        <Stack.Screen name="Story" component={StoryScreen} />
        <Stack.Screen name="RapidFire" component={RapidFireScreen} options={round} />
        <Stack.Screen name="Settings" component={SettingsScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
