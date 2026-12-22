/**
 * Native audio backend (Android / iOS): react-native-audio-api implements the
 * Web Audio API natively, so the engines keep the same scheduling code.
 */
import { AudioContext as NativeAudioContext, AudioRecorder, AudioManager } from 'react-native-audio-api';

export type MicBufferCallback = (buffer: Float32Array, sampleRate: number) => void;

export function createAudioContext(): AudioContext {
  // The native implementation follows the Web Audio spec for every node the engines use.
  return new NativeAudioContext() as unknown as AudioContext;
}

/** Starts the microphone. Resolves to a stop function; rejects if permission is denied. */
export async function startMicCapture(onBuffer: MicBufferCallback): Promise<() => void> {
  const status = await AudioManager.requestRecordingPermissions();
  if (status !== 'Granted') throw new Error('Microphone permission denied');

  const recorder = new AudioRecorder();
  const sampleRate = 44100;
  const setup = recorder.onAudioReady({ sampleRate, bufferLength: 2048, channelCount: 1 }, (event) => {
    const data = event.buffer.getChannelData(0);
    onBuffer(data, event.buffer.sampleRate || sampleRate);
  });
  if (setup.status === 'error') throw new Error(setup.message);
  const started = await recorder.start();
  if (started.status === 'error') {
    recorder.clearOnAudioReady();
    throw new Error(started.message);
  }
  return () => {
    recorder.clearOnAudioReady();
    recorder.stop().catch(() => {});
  };
}
