import type { ScaleDefinition } from '@/types';

export const SCALE_TYPES: ScaleDefinition[] = [
  { name: 'Major', intervals: [0, 2, 4, 5, 7, 9, 11] },
  { name: 'Natural Minor', intervals: [0, 2, 3, 5, 7, 8, 10] },
  { name: 'Major Pentatonic', intervals: [0, 2, 4, 7, 9] },
  { name: 'Minor Pentatonic', intervals: [0, 3, 5, 7, 10] },
  { name: 'Blues', intervals: [0, 3, 5, 6, 7, 10] },
  { name: 'Harmonic Minor', intervals: [0, 2, 3, 5, 7, 8, 11] },
  { name: 'Melodic Minor', intervals: [0, 2, 3, 5, 7, 9, 11] },
  { name: 'Dorian', intervals: [0, 2, 3, 5, 7, 9, 10] },
  { name: 'Phrygian', intervals: [0, 1, 3, 5, 7, 8, 10] },
  { name: 'Lydian', intervals: [0, 2, 4, 6, 7, 9, 11] },
  { name: 'Mixolydian', intervals: [0, 2, 4, 5, 7, 9, 10] },
  { name: 'Locrian', intervals: [0, 1, 3, 5, 6, 8, 10] },
];

export const INTERVAL_LABELS = ['1', 'b2', '2', 'b3', '3', '4', 'b5', '5', 'b6', '6', 'b7', '7'] as const;

// Standard guitar tuning MIDI values: E2, A2, D3, G3, B3, E4
export const STANDARD_TUNING_MIDI = [40, 45, 50, 55, 59, 64] as const;

// Get scale notes on the fretboard
export function getScaleNotesOnFretboard(
  root: number, // 0-11
  intervals: number[],
  tuningMidi: readonly number[] = STANDARD_TUNING_MIDI,
  maxFret = 15
): { string: number; fret: number; note: number; interval: number }[] {
  const scaleNotes = intervals.map((i) => (root + i) % 12);
  const result: { string: number; fret: number; note: number; interval: number }[] = [];

  for (let s = 0; s < tuningMidi.length; s++) {
    const openMidi = tuningMidi[s] ?? 40;
    for (let f = 0; f <= maxFret; f++) {
      const midi = openMidi + f;
      const noteClass = midi % 12;
      const idx = scaleNotes.indexOf(noteClass);
      if (idx !== -1) {
        result.push({
          string: s,
          fret: f,
          note: noteClass,
          interval: intervals[idx] ?? 0,
        });
      }
    }
  }
  return result;
}

export const POSITION_RANGES: { label: string; min: number; max: number }[] = [
  { label: 'Open', min: 0, max: 4 },
  { label: '3-7', min: 3, max: 7 },
  { label: '5-9', min: 5, max: 9 },
  { label: '7-11', min: 7, max: 11 },
  { label: '10-14', min: 10, max: 14 },
  { label: 'Full', min: 0, max: 15 },
];
