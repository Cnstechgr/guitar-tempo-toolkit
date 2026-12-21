import { Platform, StyleSheet } from 'react-native';

// ---- Palettes ----
export const DarkPalette = {
  background: '#12151C',
  surface: '#1B2029',
  surfaceRaised: '#242B37',
  hairline: '#2E3644',
  text: '#F2EEE4',
  textSecondary: '#9AA3B2',
  gold: '#E3B341',
  goldOnGold: '#12151C',
  accent: '#E26D5A',
  fretboardWood: '#3A2A22',
  fretNickel: '#8C93A0',
} as const;

export const LightPalette = {
  background: '#F5F2EA',
  surface: '#FFFFFF',
  surfaceRaised: '#ECE7DB',
  hairline: '#DDD6C6',
  text: '#1A1D24',
  textSecondary: '#5B6270',
  gold: '#B8861B',
  goldOnGold: '#FFFFFF',
  accent: '#C2503E',
  fretboardWood: '#C9A57A',
  fretNickel: '#8C93A0',
} as const;

export interface Palette {
  readonly background: string;
  readonly surface: string;
  readonly surfaceRaised: string;
  readonly hairline: string;
  readonly text: string;
  readonly textSecondary: string;
  readonly gold: string;
  readonly goldOnGold: string;
  readonly accent: string;
  readonly fretboardWood: string;
  readonly fretNickel: string;
}

// ---- Fonts ----
export const FontFamilies = {
  displaySemiBold: 'BarlowCondensed_600SemiBold',
  bodyRegular: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodySemiBold: 'Inter_600SemiBold',
  // Fallbacks
  displayFallback: Platform.select({ ios: 'System', android: 'Roboto', default: 'Arial, sans-serif' }) ?? 'System',
  bodyFallback: Platform.select({ ios: 'System', android: 'Roboto', default: 'Arial, sans-serif' }) ?? 'System',
} as const;

// ---- Type Scale ----
export const TypeScale = {
  display: { fontSize: 88, fontFamily: FontFamilies.displaySemiBold },
  hero: { fontSize: 64, fontFamily: FontFamilies.displaySemiBold },
  title: { fontSize: 20, fontFamily: FontFamilies.bodySemiBold },
  body: { fontSize: 15, fontFamily: FontFamilies.bodyRegular },
  caption: { fontSize: 12, fontFamily: FontFamilies.bodyMedium, letterSpacing: 0.6, textTransform: 'uppercase' as const },
} as const;

// ---- Spacing (8pt grid) ----
export const Spacing = {
  xxs: 4,
  xs: 8,
  sm: 16,
  md: 24,
  lg: 32,
  xl: 48,
} as const;

// ---- Radii ----
export const Radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
} as const;

// ---- Tempo Markings ----
export const TempoMarkings: { label: string; min: number; max: number }[] = [
  { label: 'Grave', min: 20, max: 39 },
  { label: 'Largo', min: 40, max: 59 },
  { label: 'Larghetto', min: 60, max: 65 },
  { label: 'Adagio', min: 66, max: 75 },
  { label: 'Andante', min: 76, max: 107 },
  { label: 'Moderato', min: 108, max: 119 },
  { label: 'Allegro', min: 120, max: 167 },
  { label: 'Vivace', min: 168, max: 175 },
  { label: 'Presto', min: 176, max: 199 },
  { label: 'Prestissimo', min: 200, max: 300 },
];

export function getTempoMarking(bpm: number): string {
  return TempoMarkings.find((t) => bpm >= t.min && bpm <= t.max)?.label ?? '';
}

// ---- Limits ----
export const BPM_MIN = 20;
export const BPM_MAX = 300;

// ---- Sounds ----
export const SOUND_OPTIONS: { value: import('@/types').SoundType; label: string }[] = [
  { value: 'click', label: 'Click' },
  { value: 'woodblock', label: 'Wood' },
  { value: 'beep', label: 'Digital' },
  { value: 'kick', label: 'Deep' },
];

export const SUBDIVISION_OPTIONS: { value: import('@/types').SubdivisionType; label: string }[] = [
  { value: 'quarter', label: 'Quarter' },
  { value: 'eighth', label: 'Eighths' },
  { value: 'triplet', label: 'Triplets' },
  { value: 'sixteenth', label: 'Sixteenths' },
  { value: 'swing', label: 'Swing' },
];

export const TIME_SIG_PRESETS = [
  { label: '2/4', beats: 2, noteValue: 4 as const },
  { label: '3/4', beats: 3, noteValue: 4 as const },
  { label: '4/4', beats: 4, noteValue: 4 as const },
  { label: '5/4', beats: 5, noteValue: 4 as const },
  { label: '6/8', beats: 6, noteValue: 8 as const },
  { label: '7/8', beats: 7, noteValue: 8 as const },
  { label: '12/8', beats: 12, noteValue: 8 as const },
];

// ---- Note names ----
export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;
export const NOTE_NAMES_FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'] as const;

export function midiToNoteName(midi: number, useFlats = false): string {
  const names = useFlats ? NOTE_NAMES_FLAT : NOTE_NAMES;
  const name = names[midi % 12];
  const octave = Math.floor(midi / 12) - 1;
  return `${name}${octave}`;
}

export function midiToFrequency(midi: number, a4 = 440): number {
  return a4 * Math.pow(2, (midi - 69) / 12);
}

export function frequencyToMidi(freq: number, a4 = 440): number {
  return 12 * Math.log2(freq / a4) + 69;
}

// ---- Shared styles helper ----
export function createSharedStyles(p: Palette) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: p.background },
    card: {
      backgroundColor: p.surface,
      borderRadius: Radii.lg,
      padding: Spacing.sm,
      borderWidth: 1,
      borderColor: p.hairline,
    },
    heroCard: {
      backgroundColor: p.surfaceRaised,
      borderRadius: Radii.lg,
      padding: Spacing.sm,
      borderWidth: 1,
      borderColor: p.hairline,
    },
    primaryButton: {
      backgroundColor: p.gold,
      borderRadius: Radii.md,
      height: 52,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
      paddingHorizontal: Spacing.md,
    },
    primaryButtonText: {
      color: p.goldOnGold,
      fontSize: 16,
      fontFamily: FontFamilies.bodySemiBold,
    },
    outlinedButton: {
      borderRadius: Radii.md,
      height: 52,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
      paddingHorizontal: Spacing.md,
      borderWidth: 1,
      borderColor: p.hairline,
    },
    outlinedButtonText: {
      color: p.gold,
      fontSize: 15,
      fontFamily: FontFamilies.bodySemiBold,
    },
    chip: {
      backgroundColor: p.surfaceRaised,
      borderRadius: Radii.full,
      paddingVertical: 8,
      paddingHorizontal: 14,
      borderWidth: 1,
      borderColor: p.hairline,
    },
    chipSelected: {
      borderColor: p.gold,
    },
    chipText: {
      color: p.textSecondary,
      fontSize: 14,
      fontFamily: FontFamilies.bodyMedium,
    },
    chipTextSelected: {
      color: p.gold,
    },
  });
}

// Default accents for compound meters
export function defaultAccents(beats: number, noteValue: number): import('@/types').AccentLevel[] {
  const a: import('@/types').AccentLevel[] = Array(beats).fill('normal');
  a[0] = 'accent';
  if (noteValue === 8) {
    if (beats === 6) { a[3] = 'accent'; }
    else if (beats === 7) { a[2] = 'accent'; a[4] = 'accent'; }
    else if (beats === 12) { a[3] = 'accent'; a[6] = 'accent'; a[9] = 'accent'; }
  }
  return a;
}
