import React, { useEffect } from 'react';
import { useFonts } from 'expo-font';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from './src/theme/ThemeProvider';
import { FONT } from './src/theme';
import { LanguageProvider } from './src/i18n/LanguageProvider';
import { runContentValidation } from './src/data/validate';
import AppNavigator from './src/navigation/AppNavigator';
import BrandSplash from './src/components/ui/BrandSplash';
import ErrorBoundary from './src/components/ui/ErrorBoundary';
import { preloadSounds } from './src/utils/sounds';

export default function App() {
  const [fontsReady, fontsFailed] = useFonts({
    [FONT.kilim]: require('./assets/fonts/FerbunKilim.ttf'),
    [FONT.text]: require('./assets/fonts/FerbunKufam-Medium.ttf'),
    [FONT.bold]: require('./assets/fonts/FerbunKufam-Bold.ttf'),
  });

  // Surface any content-authoring mistakes (unanswerable question, empty lesson,
  // orphaned vocab theme) during development. No-op in production builds.
  useEffect(() => {
    runContentValidation();
    preloadSounds();
  }, []);

  // A font that fails to load must not lock anyone out: the system face takes over.
  if (!fontsReady && !fontsFailed) return <BrandSplash />;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <LanguageProvider>
            <ErrorBoundary>
              <AppNavigator />
            </ErrorBoundary>
          </LanguageProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
