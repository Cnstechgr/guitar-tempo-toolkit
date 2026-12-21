import { Stack, ThemeProvider, DefaultTheme } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useMemo, useState, useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PaperProvider, MD3DarkTheme, MD3LightTheme } from 'react-native-paper';
import { useFonts, BarlowCondensed_600SemiBold } from '@expo-google-fonts/barlow-condensed';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from '@expo-google-fonts/inter';
import * as SplashScreen from 'expo-splash-screen';
import { SettingsProvider, useSettings } from '@/context/SettingsContext';
import { MetronomeProvider } from '@/context/MetronomeContext';
import { PresetsProvider } from '@/context/PresetsContext';
import { PracticeLogProvider } from '@/context/PracticeLogContext';
import { DarkPalette, LightPalette } from '@/constants/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

function AppContent() {
  const { palette, isLoaded, settings } = useSettings();

  const [fontsLoaded] = useFonts({
    BarlowCondensed_600SemiBold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
  });

  useEffect(() => {
    if (fontsLoaded && isLoaded) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded, isLoaded]);

  const navTheme = useMemo(
    () => ({
      ...DefaultTheme,
      colors: {
        ...DefaultTheme.colors,
        background: 'transparent',
      },
    }),
    []
  );

  const paperTheme = useMemo(() => {
    const base = settings.theme === 'dark' ? MD3DarkTheme : MD3LightTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: palette.gold,
        background: palette.background,
        surface: palette.surface,
        onSurface: palette.text,
        onSurfaceVariant: palette.textSecondary,
        outline: palette.hairline,
      },
    };
  }, [settings.theme, palette]);

  if (!fontsLoaded || !isLoaded) {
    return (
      <View style={[loadingStyles.container, { backgroundColor: DarkPalette.background }]}>
        <ActivityIndicator size="large" color={DarkPalette.gold} />
      </View>
    );
  }

  return (
    <PaperProvider theme={paperTheme}>
      <ThemeProvider value={navTheme}>
        <StatusBar style={settings.theme === 'dark' ? 'light' : 'dark'} />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: 'transparent' },
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="tabs" />
          <Stack.Screen name="presets" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="licenses" options={{ animation: 'default' }} />
        </Stack>
      </ThemeProvider>
    </PaperProvider>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <SettingsProvider>
          <MetronomeProvider>
            <PresetsProvider>
              <PracticeLogProvider>
                <AppContent />
              </PracticeLogProvider>
            </PresetsProvider>
          </MetronomeProvider>
        </SettingsProvider>
      </GestureHandlerRootView>
    </SafeAreaProvider>
  );
}

const loadingStyles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});
