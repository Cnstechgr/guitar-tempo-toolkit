/**
 * Drone engine: plays a continuous tone at a given MIDI note.
 * Uses sawtooth + sine one octave up through lowpass.
 */

class DroneEngine {
  private audioCtx: AudioContext | null = null;
  private osc1: OscillatorNode | null = null;
  private osc2: OscillatorNode | null = null;
  private gainNode: GainNode | null = null;
  private filterNode: BiquadFilterNode | null = null;
  private _isPlaying = false;
  private _midi = 40;
  private _volume = 0.5;
  private _a4 = 440;

  get isPlaying() { return this._isPlaying; }
  get midi() { return this._midi; }
  get volume() { return this._volume; }

  private ensureCtx(): AudioContext {
    if (!this.audioCtx) {
      const W = typeof window !== 'undefined' ? (window as unknown as Record<string, unknown>) : undefined;
      const ACtor = (W?.['AudioContext'] ?? W?.['webkitAudioContext']) as (new () => AudioContext) | undefined;
      if (!ACtor) throw new Error('AudioContext not available');
      this.audioCtx = new ACtor();
    }
    if (this.audioCtx.state === 'suspended') this.audioCtx.resume();
    return this.audioCtx;
  }

  private midiToFreq(midi: number): number {
    return this._a4 * Math.pow(2, (midi - 69) / 12);
  }

  setA4(a4: number) { this._a4 = a4; }

  start(midi: number, volume: number) {
    if (this._isPlaying) this.stop();
    try {
      const ctx = this.ensureCtx();
      this._midi = midi;
      this._volume = volume;
      const freq = this.midiToFreq(midi);

      this.filterNode = ctx.createBiquadFilter();
      this.filterNode.type = 'lowpass';
      this.filterNode.frequency.value = 1800;

      this.gainNode = ctx.createGain();
      this.gainNode.gain.setValueAtTime(0, ctx.currentTime);
      this.gainNode.gain.linearRampToValueAtTime(volume * 0.3, ctx.currentTime + 0.3);

      this.osc1 = ctx.createOscillator();
      this.osc1.type = 'sawtooth';
      this.osc1.frequency.value = freq;

      this.osc2 = ctx.createOscillator();
      this.osc2.type = 'sine';
      this.osc2.frequency.value = freq * 2;

      const osc2Gain = ctx.createGain();
      osc2Gain.gain.value = 0.3;

      this.osc1.connect(this.filterNode);
      this.osc2.connect(osc2Gain);
      osc2Gain.connect(this.filterNode);
      this.filterNode.connect(this.gainNode);
      this.gainNode.connect(ctx.destination);

      this.osc1.start();
      this.osc2.start();
      this._isPlaying = true;
    } catch {
      this._isPlaying = false;
    }
  }

  setVolume(vol: number) {
    this._volume = vol;
    if (this.gainNode && this.audioCtx) {
      this.gainNode.gain.setValueAtTime(vol * 0.3, this.audioCtx.currentTime);
    }
  }

  stop() {
    if (!this._isPlaying) return;
    try {
      if (this.gainNode && this.audioCtx) {
        const t = this.audioCtx.currentTime;
        this.gainNode.gain.setValueAtTime(this.gainNode.gain.value, t);
        this.gainNode.gain.linearRampToValueAtTime(0, t + 0.3);
        setTimeout(() => {
          this.osc1?.stop();
          this.osc2?.stop();
          this.osc1?.disconnect();
          this.osc2?.disconnect();
          this.filterNode?.disconnect();
          this.gainNode?.disconnect();
          this.osc1 = null;
          this.osc2 = null;
          this.filterNode = null;
          this.gainNode = null;
        }, 350);
      }
    } catch {}
    this._isPlaying = false;
  }

  dispose() {
    this.stop();
    if (this.audioCtx) {
      this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
  }
}

export const droneEngine = new DroneEngine();
