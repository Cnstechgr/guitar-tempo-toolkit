import { Tabs } from 'expo-router';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { useSettings } from '@/context/SettingsContext';
import { FontFamilies } from '@/constants/theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';

type IconName = ComponentProps<typeof MaterialDesignIcons>['name'];

const TABS: { name: string; title: string; icon: IconName }[] = [
  { name: 'index', title: 'Metronome', icon: 'metronome' },
  { name: 'trainer', title: 'Trainer', icon: 'speedometer' },
  { name: 'tuner', title: 'Tuner', icon: 'tune-vertical' },
  { name: 'scales', title: 'Scales', icon: 'guitar-pick' },
  { name: 'settings', title: 'Settings', icon: 'cog' },
];

export default function TabsLayout() {
  const { palette } = useSettings();
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: palette.surface,
          borderTopColor: palette.hairline,
          borderTopWidth: 1,
          paddingBottom: insets.bottom,
          height: 60 + insets.bottom,
        },
        tabBarActiveTintColor: palette.gold,
        tabBarInactiveTintColor: palette.textSecondary,
        tabBarLabelStyle: {
          fontFamily: FontFamilies.bodyMedium,
          fontSize: 11,
        },
        sceneStyle: { backgroundColor: palette.background },
      }}
    >
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            tabBarIcon: ({ color, size }: { color: ColorValue; size: number }) => (
              <MaterialDesignIcons name={tab.icon} size={size} color={color} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
