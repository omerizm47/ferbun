import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useOnboardingStore } from '../stores/onboardingStore';
import { useSettingsStore } from '../stores/settingsStore';
import { useProgressStore } from '../stores/progressStore';
import { scheduleDailyReminder, cancelDailyReminder, hasNotificationPermission } from '../utils/notifications';
import { useTheme } from '../theme/ThemeProvider';
import { useLang } from '../i18n/LanguageProvider';
import CraftedTabBar from '../components/ui/CraftedTabBar';
import BrandSplash from '../components/ui/BrandSplash';

import OnboardingScreen from '../screens/OnboardingScreen';
import LanguagePickerScreen from '../screens/LanguagePickerScreen';
import HomeScreen from '../screens/HomeScreen';
import VocabScreen from '../screens/VocabScreen';
import StoriesListScreen from '../screens/StoriesListScreen';
import ProfileScreen from '../screens/ProfileScreen';
import LessonScreen from '../screens/LessonScreen';
import UnitScreen from '../screens/UnitScreen';
import FlashcardScreen from '../screens/FlashcardScreen';
import StoryScreen from '../screens/StoryScreen';
import RapidFireScreen from '../screens/RapidFireScreen';

export type RootStackParamList = {
  MainTabs: undefined;
  Lesson: { lessonId: string; unitId: string };
  Unit: { unitId: string; courseId: string };
  Flashcard: { theme?: string; mode?: 'review' | 'weak' };
  Story: { storyId: string };
  RapidFire: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator();

function MainTabs() {
  return (
    <Tab.Navigator
      tabBar={(props) => <CraftedTabBar {...props} />}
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
  const { chosen, lang } = useLang();
  const { colors: c, scheme } = useTheme();

  // Match React Navigation's scene/window background to the active scheme so the
  // default white background never shows through (e.g. behind the tab bar's
  // rounded top corners) in dark mode.
  const navTheme = useMemo(() => {
    const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        background: c.cream[50],
        card: c.cream[50],
        text: c.midnight[800],
        border: c.gray[200],
        primary: c.fire[600],
      },
    };
  }, [scheme, c]);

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

  if (showOnboarding === null || !progressHydrated) return <BrandSplash colors={c} />; // loading

  // Brand-new users pick their base language before the intro carousel, so the
  // onboarding copy is already in their language. Existing testers are past
  // onboarding, so they never see this and stay on English until they switch
  // it in Profile.
  if (showOnboarding && !chosen) return <LanguagePickerScreen />;

  if (showOnboarding) {
    return <OnboardingScreen onComplete={complete} />;
  }

  return (
    <NavigationContainer theme={navTheme}>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="MainTabs" component={MainTabs} />
        <Stack.Screen name="Unit" component={UnitScreen} />
        <Stack.Screen
          name="Lesson"
          component={LessonScreen}
          options={{ gestureEnabled: false }}
        />
        <Stack.Screen name="Flashcard" component={FlashcardScreen} />
        <Stack.Screen name="Story" component={StoryScreen} />
        <Stack.Screen name="RapidFire" component={RapidFireScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
