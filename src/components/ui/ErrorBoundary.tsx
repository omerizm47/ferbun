import React, { useMemo } from 'react';
import { View, Text, Pressable, ScrollView, Share, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SPACING, RADIUS, FONT_SIZE, ThemeColors } from '../../theme';
import { useColors } from '../../theme/ThemeProvider';
import { useT } from '../../i18n/LanguageProvider';
import { STORAGE_KEY, useProgressStore } from '../../stores/progressStore';
import { showNotice } from '../../utils/confirm';

interface State {
  failed: boolean;
}

/**
 * Stands between a screen that throws while drawing and a blank app. It offers
 * to draw everything again, and a copy of the learner's progress for the case
 * that this does not help. It never deletes or resets anything.
 */
export default class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error('A screen failed to draw:', error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return <CrashScreen onRetry={() => this.setState({ failed: false })} />;
  }
}

/** The progress as it would be exported, or as it lies on the disk when it was never read. */
async function progressText(): Promise<string | null> {
  const { hydrated, exportProgress } = useProgressStore.getState();
  if (hydrated) {
    try {
      return exportProgress();
    } catch {
      // What broke the screen can break this too. The saved text is still there.
    }
  }
  return AsyncStorage.getItem(STORAGE_KEY);
}

// Plain views and text only: the drawings and animations of the other screens
// may be what failed.
function CrashScreen({ onRetry }: { onRetry: () => void }) {
  const c = useColors();
  const t = useT();
  const s = useMemo(() => makeStyles(c), [c]);

  const saveCopy = async () => {
    try {
      const message = await progressText();
      if (!message) throw new Error('nothing saved');
      await Share.share({ message });
    } catch {
      showNotice({ title: t.storage.saveFailedTitle, message: t.storage.saveFailedMessage, closeText: t.common.close });
    }
  };

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.content}>
      <Text style={s.title} accessibilityRole="header">{t.crash.title}</Text>
      <Text style={s.message}>{t.crash.message}</Text>
      <View style={s.actions}>
        <Pressable onPress={onRetry} style={[s.button, s.primary]} accessibilityRole="button">
          <Text style={[s.label, { color: c.onAccent }]}>{t.storage.retry}</Text>
        </Pressable>
        <Pressable onPress={saveCopy} style={[s.button, s.secondary]} accessibilityRole="button">
          <Text style={[s.label, { color: c.midnight[800] }]}>{t.crash.saveCopy}</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.cream[50] },
  content: { flexGrow: 1, justifyContent: 'center', width: '100%', maxWidth: 480, alignSelf: 'center', paddingHorizontal: SPACING.lg, paddingVertical: SPACING.xxl },
  title: { fontSize: FONT_SIZE.xl, fontWeight: '800', color: c.midnight[800], textAlign: 'center' },
  message: { fontSize: FONT_SIZE.md, lineHeight: 24, color: c.gray[600], textAlign: 'center', marginTop: SPACING.md },
  actions: { gap: SPACING.md, marginTop: SPACING.xl },
  button: { minHeight: 52, paddingVertical: SPACING.sm, paddingHorizontal: SPACING.md, borderRadius: RADIUS.lg, justifyContent: 'center', alignItems: 'center' },
  primary: { backgroundColor: c.fireSolid },
  secondary: { borderWidth: 2, borderColor: c.gray[300] },
  label: { fontSize: FONT_SIZE.md, fontWeight: '700', textAlign: 'center' },
});
