import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { Preset, MetronomeConfig } from '@/types';
import { loadPresets, savePresets, SAMPLE_PRESETS } from '@/services/storage';

interface PresetsContextValue {
  presets: Preset[];
  addPreset: (config: MetronomeConfig, name: string) => void;
  deletePreset: (id: string) => void;
  renamePreset: (id: string, name: string) => void;
  reorderPresets: (from: number, to: number) => void;
  clearSamples: () => void;
  hasSamples: boolean;
}

const PresetsContext = createContext<PresetsContextValue>({
  presets: [],
  addPreset: () => {},
  deletePreset: () => {},
  renamePreset: () => {},
  reorderPresets: () => {},
  clearSamples: () => {},
  hasSamples: false,
});

export function PresetsProvider({ children }: { children: React.ReactNode }) {
  const [presets, setPresets] = useState<Preset[]>([]);

  useEffect(() => {
    loadPresets().then(setPresets);
  }, []);

  const persist = useCallback((next: Preset[]) => {
    setPresets(next);
    savePresets(next);
  }, []);

  const addPreset = useCallback((config: MetronomeConfig, name: string) => {
    setPresets((prev) => {
      // Remove samples when saving first real preset
      const withoutSamples = prev.filter((p) => !p.isSample);
      const newPreset: Preset = {
        id: Date.now().toString(36),
        name,
        bpm: config.bpm,
        beats: config.beats,
        noteValue: config.noteValue,
        subdivision: config.subdivision,
        accents: [...config.accents],
        sound: config.sound,
        isSample: false,
      };
      const next = [...withoutSamples, newPreset];
      savePresets(next);
      return next;
    });
  }, []);

  const deletePreset = useCallback((id: string) => {
    setPresets((prev) => {
      const next = prev.filter((p) => p.id !== id);
      savePresets(next);
      return next;
    });
  }, []);

  const renamePreset = useCallback((id: string, name: string) => {
    setPresets((prev) => {
      const next = prev.map((p) => p.id === id ? { ...p, name } : p);
      savePresets(next);
      return next;
    });
  }, []);

  const reorderPresets = useCallback((from: number, to: number) => {
    setPresets((prev) => {
      const next = [...prev];
      const [item] = next.splice(from, 1);
      if (item) next.splice(to, 0, item);
      savePresets(next);
      return next;
    });
  }, []);

  const clearSamples = useCallback(() => {
    setPresets((prev) => {
      const next = prev.filter((p) => !p.isSample);
      savePresets(next);
      return next;
    });
  }, []);

  const hasSamples = presets.some((p) => p.isSample);

  return (
    <PresetsContext.Provider value={{ presets, addPreset, deletePreset, renamePreset, reorderPresets, clearSamples, hasSamples }}>
      {children}
    </PresetsContext.Provider>
  );
}

export function usePresets() {
  return useContext(PresetsContext);
}
