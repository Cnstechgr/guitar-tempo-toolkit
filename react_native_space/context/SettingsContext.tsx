import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import type { AppSettings, ThemeMode } from '@/types';
import { loadSettings, saveSettings, DEFAULT_SETTINGS, resetAllSettings } from '@/services/storage';
import { DarkPalette, LightPalette, type Palette } from '@/constants/theme';

interface SettingsContextValue {
  settings: AppSettings;
  palette: Palette;
  updateSettings: (partial: Partial<AppSettings>) => void;
  resetAll: () => Promise<void>;
  isLoaded: boolean;
}

const SettingsContext = createContext<SettingsContextValue>({
  settings: DEFAULT_SETTINGS,
  palette: DarkPalette,
  updateSettings: () => {},
  resetAll: async () => {},
  isLoaded: false,
});

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [isLoaded, setIsLoaded] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    loadSettings().then((s) => {
      setSettings(s);
      setIsLoaded(true);
    });
  }, []);

  const updateSettings = useCallback((partial: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...partial };
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => saveSettings(next), 300);
      return next;
    });
  }, []);

  const resetAll = useCallback(async () => {
    await resetAllSettings();
    setSettings(DEFAULT_SETTINGS);
  }, []);

  const palette = settings.theme === 'dark' ? DarkPalette : LightPalette;

  return (
    <SettingsContext.Provider value={{ settings, palette, updateSettings, resetAll, isLoaded }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  return useContext(SettingsContext);
}
