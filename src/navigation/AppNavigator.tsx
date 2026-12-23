import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, ScrollView, StatusBar } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  CommonActions, DarkTheme, DefaultTheme, NavigationContainer, StackActions, createNavigationContainerRef,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { ONBOARDING_KEY, useOnboardingStore } from '../stores/onboardingStore';
import { useSettingsStore } from '../stores/settingsStore';
import { useProgressStore } from '../stores/progressStore';
import { syncReminders } from '../stores/reminderSync';
import { getTrack } from '../data/tracks';
import { ReminderWord, clearDeliveredReminders, listenForReminderTaps } from '../utils/notifications';
import { nextLesson } from '../utils/unlock';
import { useTheme } from '../theme/ThemeProvider';
import { useLang } from '../i18n/LanguageProvider';
import CraftedTabBar from '../components/ui/CraftedTabBar';
import BrandSplash from '../components/ui/BrandSplash';
import EmptyState from '../components/ui/EmptyState';

import OnboardingScreen, { OnboardingExit } from '../screens/OnboardingScreen';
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
import PlacementScreen from '../screens/PlacementScreen';

export type RootStackParamList = {
  MainTabs: undefined;
  Lesson: { lessonId: string; unitId: string };
  Unit: { unitId: string; courseId: string };
  /** `vocabId` opens the deck at that word. */
  Flashcard: { theme?: string; mode?: 'review' | 'weak'; vocabId?: string };
  Story: { storyId: string };
  RapidFire: undefined;
  Placement: undefined;
};

const navigationRef = createNavigationContainerRef<RootStackParamList>();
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

/** What the navigator opens on. Everything else lies on top of the tabs, so going back always leads to them. */
function openingState(landing: OnboardingExit) {
  const { activeTrack, isLessonPassed } = useProgressStore.getState();
  const first = landing === 'lesson' ? nextLesson(isLessonPassed, getTrack(activeTrack).content.courses) : undefined;
  if (first) {
    return { routes: [{ name: 'MainTabs' }, { name: 'Lesson', params: { lessonId: first.lessonId, unitId: first.unitId } }] };
  }
  if (landing === 'placement') return { routes: [{ name: 'MainTabs' }, { name: 'Placement' }] };
  if (landing === 'profile') return { routes: [{ name: 'MainTabs', state: { routes: [{ name: 'Profile' }] } }] };
  return undefined;
}

/** Show the word a reminder was about, as the first card of its deck. */
function openReminderWord({ vocabId, trackId }: ReminderWord) {
  const word = getTrack(trackId).content.vocabulary.find((w) => w.id === vocabId);
  if (!word) return;
  const params = { theme: word.theme, vocabId };
  const { activeTrack, setActiveTrack } = useProgressStore.getState();
  const current = navigationRef.getCurrentRoute()?.name;
  if (trackId === activeTrack) {
    // A deck keeps one running session, so a second one takes its place.
    navigationRef.dispatch(current === 'Flashcard' ? StackActions.replace('Flashcard', params) : StackActions.push('Flashcard', params));
    return;
  }
  // The open screens belong to the variety being left, so they close. That would
  // break off a lesson and lose a test, and both are worth more than the word.
  if (current === 'Lesson' || current === 'Placement') return;
  // The screens close first: a session that is running is saved as it closes, and
  // that has to happen under its own variety.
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
  const hasProgress = useProgressStore((s) => s.totalXp > 0 || Object.keys(s.lessonProgress).length > 0);
  const { chosen, lang, t } = useLang();
  const { colors: c, scheme } = useTheme();
  const [landing, setLanding] = useState<OnboardingExit>('home');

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

  // The intro is asked for again in Profile, by someone who is not new: they are
  // shown the slides only.
  const usedBefore = useRef(false);
  if (showOnboarding === false) usedBefore.current = true;
  const replay = showOnboarding === true && (usedBefore.current || hasProgress);
  useEffect(() => {
    // Asking for the replay cleared the flag. Closing the app during it must not
    // make a new learner of them.
    if (replay) AsyncStorage.setItem(ONBOARDING_KEY, 'true').catch(() => {});
  }, [replay]);

  if (onboardingError || progressError) {
    return (
      <ScrollView style={{ backgroundColor: c.cream[50] }} contentContainerStyle={{ flexGrow: 1 }}>
        <StatusBar barStyle={scheme === 'dark' ? 'light-content' : 'dark-content'} />
        <EmptyState
          icon="cloud-offline-outline"
          title={t.storage.loadErrorTitle}
          message={t.storage.loadErrorMessage}
          actionLabel={t.storage.retry}
          onAction={loadEverything}
        />
      </ScrollView>
    );
  }

  if (showOnboarding === null || !progressHydrated) return <BrandSplash colors={c} />; // loading

  // New learners pick their base language first, so that everything after it is
  // already in their language. Everyone else changes it in Profile.
  if (showOnboarding && !replay && !chosen) return <LanguagePickerScreen />;

  if (showOnboarding) {
    return <OnboardingScreen replay={replay} onComplete={(exit) => { setLanding(exit); complete(); }} />;
  }

  return (
    <NavigationContainer ref={navigationRef} theme={navTheme} initialState={openingState(landing)} onReady={openTappedWord}>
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
        <Stack.Screen name="Placement" component={PlacementScreen} options={{ gestureEnabled: false }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
