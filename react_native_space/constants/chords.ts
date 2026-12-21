import type { ChordVoicing } from '@/types';

// Open chord voicings
// frets: [E2, A, D, G, B, E4] — -1 = muted, 0 = open
export const OPEN_CHORDS: ChordVoicing[] = [
  { name: 'C', frets: [-1, 3, 2, 0, 1, 0], fingers: [0, 3, 2, 0, 1, 0], category: 'open', root: 'C', quality: 'Major' },
  { name: 'A', frets: [-1, 0, 2, 2, 2, 0], fingers: [0, 0, 1, 2, 3, 0], category: 'open', root: 'A', quality: 'Major' },
  { name: 'G', frets: [3, 2, 0, 0, 0, 3], fingers: [2, 1, 0, 0, 0, 3], category: 'open', root: 'G', quality: 'Major' },
  { name: 'E', frets: [0, 2, 2, 1, 0, 0], fingers: [0, 2, 3, 1, 0, 0], category: 'open', root: 'E', quality: 'Major' },
  { name: 'D', frets: [-1, -1, 0, 2, 3, 2], fingers: [0, 0, 0, 1, 3, 2], category: 'open', root: 'D', quality: 'Major' },
  { name: 'Am', frets: [-1, 0, 2, 2, 1, 0], fingers: [0, 0, 2, 3, 1, 0], category: 'open', root: 'A', quality: 'Minor' },
  { name: 'Em', frets: [0, 2, 2, 0, 0, 0], fingers: [0, 2, 3, 0, 0, 0], category: 'open', root: 'E', quality: 'Minor' },
  { name: 'Dm', frets: [-1, -1, 0, 2, 3, 1], fingers: [0, 0, 0, 2, 3, 1], category: 'open', root: 'D', quality: 'Minor' },
  { name: 'A7', frets: [-1, 0, 2, 0, 2, 0], fingers: [0, 0, 1, 0, 2, 0], category: 'open', root: 'A', quality: '7' },
  { name: 'B7', frets: [-1, 2, 1, 2, 0, 2], fingers: [0, 2, 1, 3, 0, 4], category: 'open', root: 'B', quality: '7' },
  { name: 'C7', frets: [-1, 3, 2, 3, 1, 0], fingers: [0, 3, 2, 4, 1, 0], category: 'open', root: 'C', quality: '7' },
  { name: 'D7', frets: [-1, -1, 0, 2, 1, 2], fingers: [0, 0, 0, 2, 1, 3], category: 'open', root: 'D', quality: '7' },
  { name: 'E7', frets: [0, 2, 0, 1, 0, 0], fingers: [0, 2, 0, 1, 0, 0], category: 'open', root: 'E', quality: '7' },
  { name: 'G7', frets: [3, 2, 0, 0, 0, 1], fingers: [3, 2, 0, 0, 0, 1], category: 'open', root: 'G', quality: '7' },
  { name: 'Cmaj7', frets: [-1, 3, 2, 0, 0, 0], fingers: [0, 3, 2, 0, 0, 0], category: 'open', root: 'C', quality: 'Maj7' },
  { name: 'Dmaj7', frets: [-1, -1, 0, 2, 2, 2], fingers: [0, 0, 0, 1, 1, 1], category: 'open', root: 'D', quality: 'Maj7' },
  { name: 'Fmaj7', frets: [-1, -1, 3, 2, 1, 0], fingers: [0, 0, 3, 2, 1, 0], category: 'open', root: 'F', quality: 'Maj7' },
  { name: 'Amaj7', frets: [-1, 0, 2, 1, 2, 0], fingers: [0, 0, 2, 1, 3, 0], category: 'open', root: 'A', quality: 'Maj7' },
  { name: 'Am7', frets: [-1, 0, 2, 0, 1, 0], fingers: [0, 0, 2, 0, 1, 0], category: 'open', root: 'A', quality: 'Min7' },
  { name: 'Em7', frets: [0, 2, 2, 0, 3, 0], fingers: [0, 1, 2, 0, 3, 0], category: 'open', root: 'E', quality: 'Min7' },
  { name: 'Dm7', frets: [-1, -1, 0, 2, 1, 1], fingers: [0, 0, 0, 2, 1, 1], category: 'open', root: 'D', quality: 'Min7' },
  { name: 'Asus2', frets: [-1, 0, 2, 2, 0, 0], fingers: [0, 0, 1, 2, 0, 0], category: 'open', root: 'A', quality: 'Sus2' },
  { name: 'Dsus2', frets: [-1, -1, 0, 2, 3, 0], fingers: [0, 0, 0, 1, 3, 0], category: 'open', root: 'D', quality: 'Sus2' },
  { name: 'Asus4', frets: [-1, 0, 2, 2, 3, 0], fingers: [0, 0, 1, 2, 3, 0], category: 'open', root: 'A', quality: 'Sus4' },
  { name: 'Dsus4', frets: [-1, -1, 0, 2, 3, 3], fingers: [0, 0, 0, 1, 2, 3], category: 'open', root: 'D', quality: 'Sus4' },
];

// Barre chord shapes: E-shape and A-shape templates
// These are relative to the root fret position
export const BARRE_SHAPES = {
  'E-Major': { frets: [0, 2, 2, 1, 0, 0], barreStrings: [0, 5] as [number, number], rootString: 0 },
  'E-Minor': { frets: [0, 2, 2, 0, 0, 0], barreStrings: [0, 5] as [number, number], rootString: 0 },
  'E-7th': { frets: [0, 2, 0, 1, 0, 0], barreStrings: [0, 5] as [number, number], rootString: 0 },
  'A-Major': { frets: [-1, 0, 2, 2, 2, 0], barreStrings: [1, 5] as [number, number], rootString: 1 },
  'A-Minor': { frets: [-1, 0, 2, 2, 1, 0], barreStrings: [1, 5] as [number, number], rootString: 1 },
  'A-7th': { frets: [-1, 0, 2, 0, 2, 0], barreStrings: [1, 5] as [number, number], rootString: 1 },
} as const;

import { NOTE_NAMES } from './theme';

// Generate barre chord at a specific root
export function generateBarreChord(
  rootName: string,
  quality: 'Major' | 'Minor' | '7th',
  shape: 'E-shape' | 'A-shape'
): ChordVoicing | null {
  const rootIdx = NOTE_NAMES.indexOf(rootName as typeof NOTE_NAMES[number]);
  if (rootIdx === -1) return null;

  const shapeKey = `${shape === 'E-shape' ? 'E' : 'A'}-${quality}` as keyof typeof BARRE_SHAPES;
  const template = BARRE_SHAPES[shapeKey];
  if (!template) return null;

  // E-shape: open E is fret 0, so root fret = rootIdx semitones from E (index 4)
  // A-shape: open A is fret 0, so root fret = rootIdx semitones from A (index 9)
  const openRoot = template.rootString === 0 ? 4 : 9; // E=4, A=9 in chromatic
  let barreFret = (rootIdx - openRoot + 12) % 12;
  if (barreFret === 0) barreFret = 12; // wrap to 12 for open shapes

  const frets = template.frets.map((f) => {
    if (f === -1) return -1;
    return f + barreFret;
  });

  return {
    name: `${rootName} ${quality === '7th' ? '7' : quality === 'Minor' ? 'm' : ''}`,
    frets,
    barreAt: barreFret,
    barreStrings: [...template.barreStrings] as [number, number],
    category: 'barre',
    root: rootName,
    quality,
    shape,
  };
}
