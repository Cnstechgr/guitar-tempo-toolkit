/**
 * Web audio backend: the browser's Web Audio API and getUserMedia.
 * The native counterpart is audioBackend.native.ts (react-native-audio-api).
 */

export type MicBufferCallback = (buffer: Float32Array, sampleRate: number) => void;

export function createAudioContext(): AudioContext {
  const W = typeof window !== 'undefined' ? (window as unknown as Record<string, unknown>) : undefined;
  const ACtor = (W?.['AudioContext'] ?? W?.['webkitAudioContext']) as (new () => AudioContext) | undefined;
  if (!ACtor) throw new Error('AudioContext not available');
  return new ACtor();
}

/** Starts the microphone. Resolves to a stop function; rejects if permission is denied. */
export async function startMicCapture(onBuffer: MicBufferCallback): Promise<() => void> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const ctx = createAudioContext();
  const source = ctx.createMediaStreamSource(stream);
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 2048;
  source.connect(analyser);
  const buffer = new Float32Array(analyser.fftSize);
  let raf = 0;
  const loop = () => {
    analyser.getFloatTimeDomainData(buffer);
    onBuffer(buffer, ctx.sampleRate);
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  return () => {
    cancelAnimationFrame(raf);
    stream.getTracks().forEach((t) => t.stop());
    ctx.close().catch(() => {});
  };
}
