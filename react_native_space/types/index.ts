// ---- Sound & Metronome Types ----
export type SoundType = 'click' | 'woodblock' | 'beep' | 'kick';
export type SubdivisionType = 'quarter' | 'eighth' | 'triplet' | 'sixteenth' | 'swing';
export type AccentLevel = 'accent' | 'normal' | 'mute';
export type NoteValue = 4 | 8;

export type EngineMode = 'normal' | 'speed' | 'gap' | 'setlist' | 'scalePractice';
export type EnginePhase = 'countIn' | 'play' | 'mute';

export interface MetronomeConfig {
  bpm: number;
  beats: number;
  noteValue: NoteValue;
  subdivision: SubdivisionType;
  accents: AccentLevel[];
  sound: SoundType;
  volume: number;
}

export interface Preset {
  id: string;
  name: string;
  bpm: number;
  beats: number;
  noteValue: NoteValue;
  subdivision: SubdivisionType;
  accents: AccentLevel[];
  sound: SoundType;
  isSample: boolean;
}

export interface SetlistConfig {
  barsPerSong: number;
}

export interface SpeedTrainerConfig {
  startBpm: number;
  targetBpm: number;
  increment: number;
  barsPerStep: number;
}

export interface GapTrainerConfig {
  playBars: number;
  muteBars: number;
}

export interface PracticeTimerConfig {
  minutes: number;
}

export type PracticeLog = Record<string, number>; // 'YYYY-MM-DD' -> seconds

export interface DroneConfig {
  midi: number;
  volume: number;
}

export interface ScaleViewConfig {
  root: number; // 0-11
  scaleType: string;
  labelMode: 'notes' | 'intervals';
  position: string;
  practiceBpm: number;
}

// ---- Settings ----
export type ThemeMode = 'dark' | 'light';
export type CountInBars = 0 | 1 | 2 | 4;

export interface AppSettings {
  theme: ThemeMode;
  leftHanded: boolean;
  defaultBpm: number;
  countInBars: 0 | 1 | 2 | 4;
  haptics: boolean;
  flashDownbeat: boolean;
  a4: number;
}

// ---- Tuner ----
export interface TuningPreset {
  id: string;
  name: string;
  strings: { note: string; midi: number }[];
}

// ---- Scales ----
export interface ScaleDefinition {
  name: string;
  intervals: number[]; // semitones from root
}

// ---- Chords ----
export interface ChordVoicing {
  name: string;
  frets: (number | -1)[]; // -1 = muted, 0 = open, 1+ = fret
  barreAt?: number;
  barreStrings?: [number, number]; // start-end string for barre
  fingers?: (number | 0)[]; // finger numbers, 0 = open/mute
  category: 'open' | 'barre';
  root: string;
  quality: string;
  shape?: string; // 'E-shape', 'A-shape'
}

// ---- Tick event from engine ----
export interface TickEvent {
  time: number;
  barIndex: number;
  beatIndex: number;
  subIndex: number;
  accentLevel: AccentLevel;
  muted: boolean;
}

export interface EngineState {
  isPlaying: boolean;
  currentBeat: number;
  currentSub: number;
  currentBar: number;
  currentBpm: number;
  phase: EnginePhase;
  mode: EngineMode;
}
