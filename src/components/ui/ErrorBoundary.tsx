import React, { useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DYE, FONT, GUTTER, MAX_WIDTH } from '../../theme';
import { useColors } from '../../theme/themeContext';
import { useT } from '../../i18n/LanguageProvider';
import { STORAGE_KEY, useProgressStore } from '../../stores/progressStore';

/**
 * Stands between a screen that throws while drawing and a blank app. It offers
 * to draw everything again, and a copy of the learner's progress for the case
 * that this does not help. It never deletes or resets anything.
 */
export default class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error('A screen failed to draw:', error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return <CrashPage onRetry={() => this.setState({ failed: false })} />;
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

// Plain views and text only: a drawing or an animation of the other pages may be what failed.
function CrashPage({ onRetry }: { onRetry: () => void }) {
  const c = useColors();
  const t = useT();
  const [failed, setFailed] = useState(false);

  const saveCopy = async () => {
    try {
      const message = await progressText();
      if (!message) throw new Error('nothing saved');
      await Share.share({ message });
      setFailed(false);
    } catch {
      setFailed(true);
    }
  };

  return (
    <ScrollView style={{ backgroundColor: c.wall }} contentContainerStyle={s.page}>
      <Text style={[s.title, { color: c.ink }]} accessibilityRole="header">{t.trouble.crashTitle}</Text>
      <Text style={[s.text, { color: c.ink2 }]}>{t.trouble.crashMessage}</Text>
      <View style={s.ways}>
        <Pressable onPress={onRetry} style={[s.button, { backgroundColor: DYE.fire }]} accessibilityRole="button">
          <Text style={[s.label, { color: c.onAction }]}>{t.common.retry}</Text>
        </Pressable>
        <Pressable onPress={saveCopy} style={[s.button, s.outline, { borderColor: c.ink2 }]} accessibilityRole="button">
          <Text style={[s.label, { color: c.ink }]}>{t.trouble.saveCopy}</Text>
        </Pressable>
        {failed && <Text style={[s.text, { color: c.wrongInk }]}>{t.trouble.copyFailed}</Text>}
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: { flexGrow: 1, justifyContent: 'center', width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', paddingHorizontal: GUTTER, paddingVertical: 60 },
  title: { fontFamily: FONT.bold, fontSize: 24, lineHeight: 34 },
  text: { fontFamily: FONT.text, fontSize: 16, lineHeight: 24, marginTop: 8 },
  ways: { gap: 12, marginTop: 28 },
  button: { minHeight: 56, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 10 },
  outline: { borderWidth: 2 },
  label: { fontFamily: FONT.bold, fontSize: 19, lineHeight: 26, textAlign: 'center' },
});
