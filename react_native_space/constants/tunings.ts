import type { TuningPreset } from '@/types';

export const TUNING_PRESETS: TuningPreset[] = [
  {
    id: 'standard',
    name: 'Standard',
    strings: [
      { note: 'E2', midi: 40 },
      { note: 'A2', midi: 45 },
      { note: 'D3', midi: 50 },
      { note: 'G3', midi: 55 },
      { note: 'B3', midi: 59 },
      { note: 'E4', midi: 64 },
    ],
  },
  {
    id: 'dropd',
    name: 'Drop D',
    strings: [
      { note: 'D2', midi: 38 },
      { note: 'A2', midi: 45 },
      { note: 'D3', midi: 50 },
      { note: 'G3', midi: 55 },
      { note: 'B3', midi: 59 },
      { note: 'E4', midi: 64 },
    ],
  },
  {
    id: 'dadgad',
    name: 'DADGAD',
    strings: [
      { note: 'D2', midi: 38 },
      { note: 'A2', midi: 45 },
      { note: 'D3', midi: 50 },
      { note: 'G3', midi: 55 },
      { note: 'A3', midi: 57 },
      { note: 'D4', midi: 62 },
    ],
  },
  {
    id: 'openg',
    name: 'Open G',
    strings: [
      { note: 'D2', midi: 38 },
      { note: 'G2', midi: 43 },
      { note: 'D3', midi: 50 },
      { note: 'G3', midi: 55 },
      { note: 'B3', midi: 59 },
      { note: 'D4', midi: 62 },
    ],
  },
  {
    id: 'opend',
    name: 'Open D',
    strings: [
      { note: 'D2', midi: 38 },
      { note: 'A2', midi: 45 },
      { note: 'D3', midi: 50 },
      { note: 'F#3', midi: 54 },
      { note: 'A3', midi: 57 },
      { note: 'D4', midi: 62 },
    ],
  },
  {
    id: 'ebstandard',
    name: 'Eb Standard',
    strings: [
      { note: 'Eb2', midi: 39 },
      { note: 'Ab2', midi: 44 },
      { note: 'Db3', midi: 49 },
      { note: 'Gb3', midi: 54 },
      { note: 'Bb3', midi: 58 },
      { note: 'Eb4', midi: 63 },
    ],
  },
  {
    id: 'dstandard',
    name: 'D Standard',
    strings: [
      { note: 'D2', midi: 38 },
      { note: 'G2', midi: 43 },
      { note: 'C3', midi: 48 },
      { note: 'F3', midi: 53 },
      { note: 'A3', midi: 57 },
      { note: 'D4', midi: 62 },
    ],
  },
];
