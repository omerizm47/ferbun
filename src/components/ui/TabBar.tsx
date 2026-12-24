import React from 'react';
import { StyleSheet, View } from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useColors } from '../../theme/themeContext';
import { useT } from '../../i18n/LanguageProvider';
import { useKeyboardUp } from '../../hooks/useKeyboardUp';
import Press from './Press';
import Txt from './Txt';

type TabKey = 'learn' | 'words' | 'stories' | 'profile';

const TABS: Record<string, TabKey> = { Home: 'learn', Vocab: 'words', Stories: 'stories', Profile: 'profile' };

// A house, two word cards, an open book, a person: shapes nobody has to learn.
const GLYPHS: Record<TabKey, { body: string; line?: string }> = {
  learn: { body: 'M3.5 11.5L12 3.5L20.5 11.5V20.5H14.5V14H9.5V20.5H3.5Z' },
  words: { body: 'M3.5 8.5H15.5V20.5H3.5Z', line: 'M8 5.5V3.5H20.5V16H18.5' },
  stories: { body: 'M12 6.5L3 3.8V17.5L12 20.5L21 17.5V3.8ZM12 6.5V20.5' },
  profile: { body: 'M12 3L16 7L12 11L8 7ZM3.8 20.5L7 13.8H17L20.2 20.5Z' },
};

/** Bottom navigation. The open page is the filled one; colour is kept for the thing to tap next. */
export default function TabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const c = useColors();
  const t = useT();
  // Riding on top of the keyboard it would only take room from what is being searched.
  if (useKeyboardUp()) return null;
  return (
    <View style={[s.bar, { backgroundColor: c.wall, borderTopColor: c.line, paddingBottom: Math.max(insets.bottom, 8) }]}>
      {state.routes.map((route, index) => {
        const focused = state.index === index;
        const key = TABS[route.name] ?? 'learn';
        const label = t.tabs[key];
        const onPress = () => {
          const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!focused && !event.defaultPrevented) navigation.navigate(route.name);
        };
        return (
          <Press
            key={route.key}
            style={s.tab}
            onPress={onPress}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={label}
            accessibilityHint={focused ? undefined : t.tabs.hint(label)}
          >
            <Svg width={26} height={26} viewBox="0 0 24 24">
              {GLYPHS[key].line && <Path d={GLYPHS[key].line} stroke={focused ? c.ink : c.ink2} strokeWidth={1.9} fill="none" />}
              <Path d={GLYPHS[key].body} fill={focused ? c.ink : 'none'} stroke={focused ? c.wall : c.ink2} strokeWidth={focused ? 0.8 : 1.9} strokeMiterlimit={8} />
            </Svg>
            <Txt v="tiny" color={focused ? c.ink : c.ink2} style={focused && s.on} numberOfLines={1}>{label}</Txt>
          </Press>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  bar: { flexDirection: 'row', borderTopWidth: 1.5, paddingTop: 9 },
  tab: { flex: 1, alignItems: 'center', gap: 4, minHeight: 48 },
  on: { fontFamily: 'FerbunKufam-Bold' },
});
