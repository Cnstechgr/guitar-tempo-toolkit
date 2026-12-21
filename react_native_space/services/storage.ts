import AsyncStorage from '@react-native-async-storage/async-storage';
import type {
  AppSettings,
  MetronomeConfig,
  Preset,
  SetlistConfig,
  SpeedTrainerConfig,
  GapTrainerConfig,
  PracticeLog,
  PracticeTimerConfig,
  DroneConfig,
  ScaleViewConfig,
} from '@/types';
import { defaultAccents } from '@/constants/theme';

// ---- Storage keys ----
const KEYS = {
  settings: 'gm.settings',
  metronome: 'gm.metronome',
  presets: 'gm.presets',
  setlist: 'gm.setlist',
  speedTrainer: 'gm.speedTrainer',
  gapTrainer: 'gm.gapTrainer',
  practiceLog: 'gm.practiceLog',
  practiceTimer: 'gm.practiceTimer',
  tuner: 'gm.tuner',
  drone: 'gm.drone',
  scales: 'gm.scales',
} as const;

// ---- Defaults ----
export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  leftHanded: false,
  defaultBpm: 100,
  countInBars: 0,
  haptics: false,
  flashDownbeat: true,
  a4: 440,
};

export const DEFAULT_METRONOME: MetronomeConfig = {
  bpm: 100,
  beats: 4,
  noteValue: 4,
  subdivision: 'quarter',
  accents: defaultAccents(4, 4),
  sound: 'click',
  volume: 0.8,
};

export const SAMPLE_PRESETS: Preset[] = [
  { id: 'sample1', name: 'Warm-up', bpm: 70, beats: 4, noteValue: 4, subdivision: 'quarter', accents: defaultAccents(4, 4), sound: 'click', isSample: true },
  { id: 'sample2', name: 'Shuffle Blues', bpm: 96, beats: 4, noteValue: 4, subdivision: 'swing', accents: defaultAccents(4, 4), sound: 'woodblock', isSample: true },
  { id: 'sample3', name: 'Waltz', bpm: 120, beats: 3, noteValue: 4, subdivision: 'quarter', accents: defaultAccents(3, 4), sound: 'beep', isSample: true },
  { id: 'sample4', name: 'Odd-time Riff', bpm: 140, beats: 7, noteValue: 8, subdivision: 'eighth', accents: defaultAccents(7, 8), sound: 'kick', isSample: true },
];

export const DEFAULT_SETLIST: SetlistConfig = { barsPerSong: 16 };

export const DEFAULT_SPEED_TRAINER: SpeedTrainerConfig = {
  startBpm: 80, targetBpm: 120, increment: 5, barsPerStep: 4,
};

export const DEFAULT_GAP_TRAINER: GapTrainerConfig = { playBars: 2, muteBars: 2 };

export const DEFAULT_PRACTICE_TIMER: PracticeTimerConfig = { minutes: 20 };

export const DEFAULT_DRONE: DroneConfig = { midi: 40, volume: 0.5 };

export const DEFAULT_SCALE_VIEW: ScaleViewConfig = {
  root: 9, // A
  scaleType: 'Minor Pentatonic',
  labelMode: 'notes',
  position: 'Full',
  practiceBpm: 80,
};

// ---- Generic helpers ----
async function loadJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return fallback;
    return { ...fallback, ...JSON.parse(raw) };
  } catch {
    return fallback;
  }
}

async function saveJson(key: string, value: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    // silently fail
  }
}

// ---- Public API ----
export const loadSettings = () => loadJson(KEYS.settings, DEFAULT_SETTINGS);
export const saveSettings = (v: AppSettings) => saveJson(KEYS.settings, v);

export const loadMetronome = () => loadJson(KEYS.metronome, DEFAULT_METRONOME);
export const saveMetronome = (v: MetronomeConfig) => saveJson(KEYS.metronome, v);

export async function loadPresets(): Promise<Preset[]> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.presets);
    if (!raw) return [...SAMPLE_PRESETS];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [...SAMPLE_PRESETS];
  } catch {
    return [...SAMPLE_PRESETS];
  }
}
export const savePresets = (v: Preset[]) => saveJson(KEYS.presets, v);

export const loadSetlist = () => loadJson(KEYS.setlist, DEFAULT_SETLIST);
export const saveSetlist = (v: SetlistConfig) => saveJson(KEYS.setlist, v);

export const loadSpeedTrainer = () => loadJson(KEYS.speedTrainer, DEFAULT_SPEED_TRAINER);
export const saveSpeedTrainer = (v: SpeedTrainerConfig) => saveJson(KEYS.speedTrainer, v);

export const loadGapTrainer = () => loadJson(KEYS.gapTrainer, DEFAULT_GAP_TRAINER);
export const saveGapTrainer = (v: GapTrainerConfig) => saveJson(KEYS.gapTrainer, v);

export async function loadPracticeLog(): Promise<PracticeLog> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.practiceLog);
    if (!raw) return {};
    return JSON.parse(raw) ?? {};
  } catch {
    return {};
  }
}
export const savePracticeLog = (v: PracticeLog) => saveJson(KEYS.practiceLog, v);

export const loadPracticeTimer = () => loadJson(KEYS.practiceTimer, DEFAULT_PRACTICE_TIMER);
export const savePracticeTimer = (v: PracticeTimerConfig) => saveJson(KEYS.practiceTimer, v);

export const loadTunerConfig = () => loadJson(KEYS.tuner, { tuningId: 'standard' });
export const saveTunerConfig = (v: { tuningId: string }) => saveJson(KEYS.tuner, v);

export const loadDrone = () => loadJson(KEYS.drone, DEFAULT_DRONE);
export const saveDrone = (v: DroneConfig) => saveJson(KEYS.drone, v);

export const loadScaleView = () => loadJson(KEYS.scales, DEFAULT_SCALE_VIEW);
export const saveScaleView = (v: ScaleViewConfig) => saveJson(KEYS.scales, v);

export async function resetPracticeLog(): Promise<void> {
  try { await AsyncStorage.removeItem(KEYS.practiceLog); } catch {}
}

export async function resetAllSettings(): Promise<void> {
  try {
    const allKeys = Object.values(KEYS);
    await AsyncStorage.multiRemove(allKeys);
  } catch {}
}
