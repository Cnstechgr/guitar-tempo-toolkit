/**
 * Metronome audio engine using Web Audio API with lookahead scheduling.
 * Works in web preview. On native, Web Audio is available through the JS engine.
 */
import { createAudioContext } from './audioBackend';
import type { SoundType, SubdivisionType, AccentLevel, NoteValue, EngineMode, EnginePhase } from '@/types';

type TickCallback = (beatIndex: number, subIndex: number, barIndex: number, phase: EnginePhase, bpm: number) => void;
type BarCallback = (barIndex: number, bpm: number) => void;
type StopCallback = (reason: string) => void;

interface EngineConfig {
  bpm: number;
  beats: number;
  noteValue: NoteValue;
  subdivision: SubdivisionType;
  accents: AccentLevel[];
  sound: SoundType;
  volume: number;
  countInBars: number;
  mode: EngineMode;
  // Speed trainer
  startBpm?: number;
  targetBpm?: number;
  increment?: number;
  barsPerStep?: number;
  // Gap trainer
  playBars?: number;
  muteBars?: number;
  // Setlist
  presetBpms?: number[];
  barsPerSong?: number;
}

const LOOKAHEAD = 25; // ms
const SCHEDULE_AHEAD = 0.15; // seconds (headroom for JS thread jank on phones)

class MetronomeEngine {
  private audioCtx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private isRunning = false;
  private timerId: ReturnType<typeof setInterval> | null = null;
  private nextNoteTime = 0;
  private currentBeat = 0;
  private currentSub = 0;
  private currentBar = 0;
  private phase: EnginePhase = 'play';
  private countInBar = 0;

  // Config
  private bpm = 100;
  private beats = 4;
  private noteValue: NoteValue = 4;
  private subdivision: SubdivisionType = 'quarter';
  private accents: AccentLevel[] = ['accent', 'normal', 'normal', 'normal'];
  private sound: SoundType = 'click';
  private volume = 0.8;
  private countInBars = 0;
  private mode: EngineMode = 'normal';

  // Speed trainer
  private startBpm = 80;
  private targetBpm = 120;
  private increment = 5;
  private barsPerStep = 4;
  private stepBar = 0;

  // Gap trainer
  private playBars = 2;
  private muteBars = 2;
  private gapBar = 0;

  // Setlist
  private presetBpms: number[] = [];
  private barsPerSong = 16;
  private setlistIndex = 0;
  private songBar = 0;

  // Callbacks
  private onTick: TickCallback | null = null;
  private onBar: BarCallback | null = null;
  private onStop: StopCallback | null = null;

  getIsRunning(): boolean { return this.isRunning; }
  getCurrentBpm(): number { return this.bpm; }
  getPhase(): EnginePhase { return this.phase; }
  getMode(): EngineMode { return this.mode; }

  setOnTick(cb: TickCallback | null) { this.onTick = cb; }
  setOnBar(cb: BarCallback | null) { this.onBar = cb; }
  setOnStop(cb: StopCallback | null) { this.onStop = cb; }

  setConfig(cfg: Partial<EngineConfig>) {
    if (cfg.bpm !== undefined) this.bpm = cfg.bpm;
    if (cfg.beats !== undefined) this.beats = cfg.beats;
    if (cfg.noteValue !== undefined) this.noteValue = cfg.noteValue;
    if (cfg.subdivision !== undefined) this.subdivision = cfg.subdivision;
    if (cfg.accents !== undefined) this.accents = [...cfg.accents];
    if (cfg.sound !== undefined) this.sound = cfg.sound;
    if (cfg.volume !== undefined) this.volume = cfg.volume;
    if (cfg.countInBars !== undefined) this.countInBars = cfg.countInBars;
    if (cfg.mode !== undefined) this.mode = cfg.mode;
    if (cfg.startBpm !== undefined) this.startBpm = cfg.startBpm;
    if (cfg.targetBpm !== undefined) this.targetBpm = cfg.targetBpm;
    if (cfg.increment !== undefined) this.increment = cfg.increment;
    if (cfg.barsPerStep !== undefined) this.barsPerStep = cfg.barsPerStep;
    if (cfg.playBars !== undefined) this.playBars = cfg.playBars;
    if (cfg.muteBars !== undefined) this.muteBars = cfg.muteBars;
    if (cfg.presetBpms !== undefined) this.presetBpms = cfg.presetBpms;
    if (cfg.barsPerSong !== undefined) this.barsPerSong = cfg.barsPerSong;
  }

  private ensureAudioContext(): AudioContext {
    if (!this.audioCtx) {
      this.audioCtx = createAudioContext();
      this.masterGain = this.audioCtx.createGain();
      this.masterGain.connect(this.audioCtx.destination);
    }
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch((e: unknown) => console.error('[metronome] resume failed', e));
    }
    return this.audioCtx;
  }

  private getSubCount(): number {
    switch (this.subdivision) {
      case 'quarter': return 1;
      case 'eighth': case 'swing': return 2;
      case 'triplet': return 3;
      case 'sixteenth': return 4;
    }
  }

  private playSound(time: number, beatIndex: number, subIndex: number) {
    const ctx = this.audioCtx;
    if (!ctx || !this.masterGain) return;

    const accentLevel = this.accents[beatIndex] ?? 'normal';
    const isMuted = accentLevel === 'mute';
    const isCountIn = this.phase === 'countIn';
    const isGapMute = this.phase === 'mute';

    if (isMuted || isGapMute) return;

    let gain: number;
    if (subIndex > 0) gain = 0.35;
    else if (accentLevel === 'accent') gain = 1.0;
    else gain = 0.6;

    gain *= this.volume;

    // During count-in, use beep sound
    const snd = isCountIn ? 'beep' : this.sound;
    if (isCountIn) gain = 0.6 * this.volume;

    switch (snd) {
      case 'click': this.playClick(ctx, time, gain, accentLevel === 'accent' && subIndex === 0); break;
      case 'woodblock': this.playWoodblock(ctx, time, gain, accentLevel === 'accent' && subIndex === 0); break;
      case 'beep': this.playBeep(ctx, time, gain, accentLevel === 'accent' && subIndex === 0); break;
      case 'kick': this.playKick(ctx, time, gain, accentLevel === 'accent' && subIndex === 0); break;
    }
  }

  private playClick(ctx: AudioContext, time: number, vol: number, isAccent: boolean) {
    // White noise burst through highpass at 3kHz
    const bufferSize = ctx.sampleRate * 0.02;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = isAccent ? 4500 : 3000;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.02);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain!);
    source.start(time);
    source.stop(time + 0.03);
  }

  private playWoodblock(ctx: AudioContext, time: number, vol: number, isAccent: boolean) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = isAccent ? 1200 : 800;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = isAccent ? 1200 : 800;
    filter.Q.value = 2;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.06);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain!);
    osc.start(time);
    osc.stop(time + 0.07);
  }

  private playBeep(ctx: AudioContext, time: number, vol: number, isAccent: boolean) {
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.value = isAccent ? 1500 : 1000;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol * 0.5, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.04);
    osc.connect(gain);
    gain.connect(this.masterGain!);
    osc.start(time);
    osc.stop(time + 0.05);
  }

  private playKick(ctx: AudioContext, time: number, vol: number, isAccent: boolean) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    const startFreq = isAccent ? 187 : 150;
    osc.frequency.setValueAtTime(startFreq, time);
    osc.frequency.exponentialRampToValueAtTime(45, time + 0.12);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.12);
    osc.connect(gain);
    gain.connect(this.masterGain!);
    osc.start(time);
    osc.stop(time + 0.13);
  }

  private scheduler() {
    const ctx = this.audioCtx;
    if (!ctx) return;

    while (this.nextNoteTime < ctx.currentTime + SCHEDULE_AHEAD) {
      this.playSound(this.nextNoteTime, this.currentBeat, this.currentSub);

      // Notify UI
      const b = this.currentBeat;
      const s = this.currentSub;
      const bar = this.currentBar;
      const ph = this.phase;
      const bpm = this.bpm;
      requestAnimationFrame(() => this.onTick?.(b, s, bar, ph, bpm));

      this.advanceNote();
    }
  }

  private advanceNote() {
    const secondsPerBeat = 60.0 / this.bpm;
    const subCount = this.getSubCount();

    if (this.subdivision === 'swing' && this.currentSub === 0) {
      // Swing: first sub gets 2/3 of beat, second gets 1/3
      this.nextNoteTime += secondsPerBeat * (2 / 3);
    } else if (this.subdivision === 'swing' && this.currentSub === 1) {
      this.nextNoteTime += secondsPerBeat * (1 / 3);
    } else {
      this.nextNoteTime += secondsPerBeat / subCount;
    }

    this.currentSub++;
    if (this.currentSub >= subCount) {
      this.currentSub = 0;
      this.currentBeat++;
      if (this.currentBeat >= this.beats) {
        this.currentBeat = 0;
        this.advanceBar();
      }
    }
  }

  private advanceBar() {
    this.currentBar++;

    if (this.phase === 'countIn') {
      this.countInBar++;
      if (this.countInBar >= this.countInBars) {
        this.phase = 'play';
        this.currentBar = 0;
        this.onModeStart();
      }
      return;
    }

    switch (this.mode) {
      case 'speed': this.advanceSpeedTrainer(); break;
      case 'gap': this.advanceGapTrainer(); break;
      case 'setlist': this.advanceSetlist(); break;
      default: break;
    }

    this.onBar?.(this.currentBar, this.bpm);
  }

  private onModeStart() {
    if (this.mode === 'speed') {
      this.bpm = this.startBpm;
      this.stepBar = 0;
    } else if (this.mode === 'gap') {
      this.gapBar = 0;
      this.phase = 'play';
    }
  }

  private advanceSpeedTrainer() {
    this.stepBar++;
    if (this.stepBar >= this.barsPerStep) {
      this.stepBar = 0;
      if (this.bpm < this.targetBpm) {
        this.bpm = Math.min(this.bpm + this.increment, this.targetBpm);
      } else {
        // Target reached - play one more round then stop
        this.stop();
        this.onStop?.('Target reached: ' + this.targetBpm + ' BPM');
      }
    }
  }

  private advanceGapTrainer() {
    this.gapBar++;
    if (this.phase === 'play') {
      if (this.gapBar >= this.playBars) {
        this.gapBar = 0;
        this.phase = 'mute';
      }
    } else {
      if (this.gapBar >= this.muteBars) {
        this.gapBar = 0;
        this.phase = 'play';
      }
    }
  }

  private advanceSetlist() {
    this.songBar++;
    if (this.barsPerSong > 0 && this.songBar >= this.barsPerSong) {
      this.songBar = 0;
      this.setlistIndex++;
      if (this.setlistIndex >= this.presetBpms.length) {
        this.stop();
        this.onStop?.('Setlist complete');
      } else {
        this.bpm = this.presetBpms[this.setlistIndex] ?? this.bpm;
      }
    }
  }

  start() {
    if (this.isRunning) return;
    try {
      const ctx = this.ensureAudioContext();
      this.isRunning = true;
      this.currentBeat = 0;
      this.currentSub = 0;
      this.currentBar = 0;
      this.stepBar = 0;
      this.gapBar = 0;
      this.songBar = 0;
      this.setlistIndex = 0;
      this.countInBar = 0;

      if (this.countInBars > 0) {
        this.phase = 'countIn';
      } else {
        this.phase = 'play';
        this.onModeStart();
      }

      this.nextNoteTime = ctx.currentTime + 0.05;
      this.timerId = setInterval(() => this.scheduler(), LOOKAHEAD);
    } catch (e) {
      console.error('[metronome] failed to start audio', e);
      this.isRunning = false;
    }
  }

  stop() {
    this.isRunning = false;
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    this.currentBeat = 0;
    this.currentSub = 0;
    this.currentBar = 0;
    this.phase = 'play';
  }

  toggle(): boolean {
    if (this.isRunning) this.stop(); else this.start();
    return this.isRunning;
  }

  // Play a reference tone
  playReferenceTone(midi: number, durationSec: number, a4 = 440) {
    try {
      const ctx = this.ensureAudioContext();
      const freq = a4 * Math.pow(2, (midi - 69) / 12);
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.3, ctx.currentTime + 0.05);
      gain.gain.setValueAtTime(0.3, ctx.currentTime + durationSec - 0.1);
      gain.gain.linearRampToValueAtTime(0, ctx.currentTime + durationSec);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + durationSec);
    } catch (e) {
      console.error('[metronome] reference tone failed', e);
    }
  }

  dispose() {
    this.stop();
    if (this.audioCtx) {
      this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
      this.masterGain = null;
    }
  }
}

export const metronomeEngine = new MetronomeEngine();
