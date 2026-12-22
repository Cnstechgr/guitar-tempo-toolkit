/**
 * Pitch detection using autocorrelation on Web Audio API.
 * Works in web preview via getUserMedia + AnalyserNode.
 */

export interface PitchResult {
  frequency: number;
  midi: number;
  cents: number;
  noteName: string;
  octave: number;
}

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export function detectPitch(
  buffer: Float32Array,
  sampleRate: number,
  a4 = 440
): PitchResult | null {
  // Check RMS
  let rms = 0;
  for (let i = 0; i < buffer.length; i++) {
    const v = buffer[i] ?? 0;
    rms += v * v;
  }
  rms = Math.sqrt(rms / buffer.length);
  if (rms < 0.01) return null;

  // Autocorrelation
  const SIZE = buffer.length;
  const corr = new Float32Array(SIZE);

  // Only lags up to SIZE/2 (+1 for interpolation) are ever read below.
  const maxLag = Math.min(SIZE, Math.floor(SIZE / 2) + 2);
  for (let lag = 0; lag < maxLag; lag++) {
    let sum = 0;
    for (let i = 0; i < SIZE - lag; i++) {
      sum += (buffer[i] ?? 0) * (buffer[i + lag] ?? 0);
    }
    corr[lag] = sum;
  }

  // Find the first dip then the first peak after it
  let d = 0;
  while (d < SIZE / 2 && (corr[d] ?? 0) > (corr[d + 1] ?? 0)) d++;

  let maxVal = -1;
  let maxIdx = d;
  for (let i = d; i < SIZE / 2; i++) {
    if ((corr[i] ?? 0) > maxVal) {
      maxVal = corr[i] ?? 0;
      maxIdx = i;
    }
  }

  if (maxIdx === 0) return null;

  // Parabolic interpolation
  const y1 = corr[maxIdx - 1] ?? 0;
  const y2 = corr[maxIdx] ?? 0;
  const y3 = corr[maxIdx + 1] ?? 0;
  const shift = (y1 - y3) / (2 * (y1 - 2 * y2 + y3));
  const period = maxIdx + (isFinite(shift) ? shift : 0);

  const frequency = sampleRate / period;

  // Valid range: 60-1400 Hz
  if (frequency < 60 || frequency > 1400) return null;

  const midi = 12 * Math.log2(frequency / a4) + 69;
  const roundedMidi = Math.round(midi);
  const cents = Math.round(1200 * Math.log2(frequency / (a4 * Math.pow(2, (roundedMidi - 69) / 12))));
  const noteName = NOTE_NAMES[((roundedMidi % 12) + 12) % 12] ?? 'C';
  const octave = Math.floor(roundedMidi / 12) - 1;

  return { frequency, midi: roundedMidi, cents, noteName, octave };
}

// Median filter for smoothing
export function medianFilter(readings: (PitchResult | null)[], count = 5): PitchResult | null {
  const valid = readings.filter((r): r is PitchResult => r !== null).slice(-count);
  if (valid.length < 3) return valid[valid.length - 1] ?? null;
  const sorted = [...valid].sort((a, b) => a.frequency - b.frequency);
  return sorted[Math.floor(sorted.length / 2)] ?? null;
}
