import React, { useState } from 'react';
import { LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SPACING } from '../theme';
import { useTheme } from '../theme/ThemeProvider';
import { haptics } from '../utils/haptics';
import FocusAwareStatusBar from '../components/ui/FocusAwareStatusBar';
import AboutSection from '../components/profile/AboutSection';
import AppSettings from '../components/profile/AppSettings';
import BadgesSection from '../components/profile/BadgesSection';
import DataSection from '../components/profile/DataSection';
import EditProfileDialog from '../components/profile/EditProfileDialog';
import LearningSettings from '../components/profile/LearningSettings';
import ProfileHeader from '../components/profile/ProfileHeader';
import ProgressSection from '../components/profile/ProgressSection';

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { colors: c, scheme } = useTheme();
  const [editing, setEditing] = useState(false);

  // The header is a dark-orange gradient (light icons); once it scrolls away the
  // cream page needs dark status-bar icons in light mode.
  const [headerHeight, setHeaderHeight] = useState(0);
  const [headerScrolledAway, setHeaderScrolledAway] = useState(false);
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const away = headerHeight > 0 && e.nativeEvent.contentOffset.y > headerHeight - insets.top;
    if (away !== headerScrolledAway) setHeaderScrolledAway(away);
  };
  const statusBarStyle = headerScrolledAway && scheme !== 'dark' ? 'dark-content' : 'light-content';

  const openEditor = () => {
    haptics.selection();
    setEditing(true);
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.cream[50] }}>
      <FocusAwareStatusBar barStyle={statusBarStyle} />
      <ScrollView contentContainerStyle={{ paddingBottom: SPACING.xxl }} showsVerticalScrollIndicator={false} onScroll={onScroll} scrollEventThrottle={32}>
        <ProfileHeader onEdit={openEditor} onLayout={(e: LayoutChangeEvent) => setHeaderHeight(e.nativeEvent.layout.height)} />
        <ProgressSection />
        <BadgesSection />
        <LearningSettings />
        <AppSettings />
        <DataSection />
        <AboutSection />
      </ScrollView>

      {/* Once the gradient header has scrolled away, give the status bar an
          opaque backdrop so the clock/battery never sit on top of content. */}
      {headerScrolledAway && (
        <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: insets.top, backgroundColor: c.cream[50] }} />
      )}

      {editing && <EditProfileDialog onClose={() => setEditing(false)} />}
    </View>
  );
}
