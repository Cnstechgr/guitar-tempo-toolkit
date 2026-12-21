import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import type { MetronomeConfig, EnginePhase, EngineMode } from '@/types';
import { loadMetronome, saveMetronome, DEFAULT_METRONOME } from '@/services/storage';
import { metronomeEngine } from '@/services/metronomeEngine';
import { defaultAccents } from '@/constants/theme';
import { useSettings } from './SettingsContext';

interface MetronomeContextValue {
  config: MetronomeConfig;
  updateConfig: (partial: Partial<MetronomeConfig>) => void;
  isPlaying: boolean;
  currentBeat: number;
  currentSub: number;
  currentBar: number;
  phase: EnginePhase;
  currentBpm: number;
  startMetronome: (mode?: EngineMode, extraConfig?: Record<string, unknown>) => void;
  stopMetronome: () => void;
  toggleMetronome: () => void;
  engineMode: EngineMode;
  stopMessage: string;
}

const MetronomeContext = createContext<MetronomeContextValue>({
  config: DEFAULT_METRONOME,
  updateConfig: () => {},
  isPlaying: false,
  currentBeat: -1,
  currentSub: -1,
  currentBar: 0,
  phase: 'play',
  currentBpm: 100,
  startMetronome: () => {},
  stopMetronome: () => {},
  toggleMetronome: () => {},
  engineMode: 'normal',
  stopMessage: '',
});

export function MetronomeProvider({ children }: { children: React.ReactNode }) {
  const { settings } = useSettings();
  const [config, setConfig] = useState<MetronomeConfig>(DEFAULT_METRONOME);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentBeat, setCurrentBeat] = useState(-1);
  const [currentSub, setCurrentSub] = useState(-1);
  const [currentBar, setCurrentBar] = useState(0);
  const [phase, setPhase] = useState<EnginePhase>('play');
  const [currentBpm, setCurrentBpm] = useState(100);
  const [engineMode, setEngineMode] = useState<EngineMode>('normal');
  const [stopMessage, setStopMessage] = useState('');
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const loaded = useRef(false);

  useEffect(() => {
    loadMetronome().then((m) => {
      // Replace bpm with settings.defaultBpm on launch
      const cfg = { ...m, bpm: settings.defaultBpm };
      setConfig(cfg);
      setCurrentBpm(cfg.bpm);
      metronomeEngine.setConfig(cfg);
      loaded.current = true;
    });
  }, []);

  useEffect(() => {
    metronomeEngine.setOnTick((beat, sub, bar, ph, bpm) => {
      setCurrentBeat(beat);
      setCurrentSub(sub);
      setCurrentBar(bar);
      setPhase(ph);
      setCurrentBpm(bpm);
    });
    metronomeEngine.setOnStop((reason) => {
      setIsPlaying(false);
      setCurrentBeat(-1);
      setCurrentSub(-1);
      setStopMessage(reason);
      setTimeout(() => setStopMessage(''), 3000);
    });
    return () => {
      metronomeEngine.setOnTick(null);
      metronomeEngine.setOnStop(null);
    };
  }, []);

  const updateConfig = useCallback((partial: Partial<MetronomeConfig>) => {
    setConfig((prev) => {
      let next = { ...prev, ...partial };
      // If beats changed, update accents array
      if (partial.beats !== undefined && partial.beats !== prev.beats) {
        next.accents = defaultAccents(partial.beats, next.noteValue);
      }
      if (partial.noteValue !== undefined && partial.noteValue !== prev.noteValue) {
        next.accents = defaultAccents(next.beats, partial.noteValue);
      }
      metronomeEngine.setConfig(next);
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => saveMetronome(next), 300);
      return next;
    });
  }, []);

  const startMetronome = useCallback((mode: EngineMode = 'normal', extraConfig?: Record<string, unknown>) => {
    setEngineMode(mode);
    setStopMessage('');
    metronomeEngine.setConfig({
      ...config,
      mode,
      countInBars: settings.countInBars,
      ...(extraConfig ?? {}),
    });
    metronomeEngine.start();
    setIsPlaying(true);
  }, [config, settings.countInBars]);

  const stopMetronome = useCallback(() => {
    metronomeEngine.stop();
    setIsPlaying(false);
    setCurrentBeat(-1);
    setCurrentSub(-1);
  }, []);

  const toggleMetronome = useCallback(() => {
    if (isPlaying) {
      stopMetronome();
    } else {
      startMetronome('normal');
    }
  }, [isPlaying, startMetronome, stopMetronome]);

  return (
    <MetronomeContext.Provider value={{
      config, updateConfig, isPlaying, currentBeat, currentSub, currentBar,
      phase, currentBpm, startMetronome, stopMetronome, toggleMetronome,
      engineMode, stopMessage,
    }}>
      {children}
    </MetronomeContext.Provider>
  );
}

export function useMetronome() {
  return useContext(MetronomeContext);
}
