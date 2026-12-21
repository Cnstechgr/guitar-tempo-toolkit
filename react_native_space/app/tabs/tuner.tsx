import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SegmentedButtons } from 'react-native-paper';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import Slider from '@react-native-community/slider';
import Svg, { Line, Circle, Path, G, Text as SvgText } from 'react-native-svg';
import { useFocusEffect } from 'expo-router';
import { useSettings } from '@/context/SettingsContext';
import { TUNING_PRESETS } from '@/constants/tunings';
import { FontFamilies, Spacing, Radii, midiToFrequency, type Palette } from '@/constants/theme';
import { detectPitch, medianFilter, type PitchResult } from '@/services/pitchDetector';
import { metronomeEngine } from '@/services/metronomeEngine';
import { droneEngine } from '@/services/droneEngine';
import { loadTunerConfig, saveTunerConfig, loadDrone, saveDrone, DEFAULT_DRONE } from '@/services/storage';
import type { DroneConfig } from '@/types';

type Segment = 'tuner' | 'drone';
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export default function TunerScreen() {
  const { palette, settings } = useSettings();
  const [segment, setSegment] = useState<Segment>('tuner');
  const [tuningId, setTuningId] = useState('standard');
  const [showTuningMenu, setShowTuningMenu] = useState(false);
  const [pitch, setPitch] = useState<PitchResult | null>(null);
  const [micPermission, setMicPermission] = useState<'granted' | 'denied' | 'prompt'>('prompt');
  const readingsRef = useRef<(PitchResult | null)[]>([]);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number>(0);
  const audioCtxRef = useRef<AudioContext | null>(null);

  // Drone state
  const [drone, setDrone] = useState<DroneConfig>(DEFAULT_DRONE);
  const [droneIsPlaying, setDroneIsPlaying] = useState(false);

  useEffect(() => {
    loadTunerConfig().then((c) => setTuningId(c.tuningId ?? 'standard'));
    loadDrone().then(setDrone);
  }, []);

  const tuning = TUNING_PRESETS.find((t) => t.id === tuningId) ?? TUNING_PRESETS[0]!;
  const a4 = settings.a4;

  // Start/stop mic based on focus & segment
  const startMic = useCallback(async () => {
    if (Platform.OS !== 'web') {
      // On native, mic tuner works only in installed build
      setMicPermission('denied');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setMicPermission('granted');
      streamRef.current = stream;

      const ctx = new AudioContext();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 4096;
      source.connect(analyser);
      analyserRef.current = analyser;

      const buffer = new Float32Array(analyser.fftSize);
      const detect = () => {
        analyser.getFloatTimeDomainData(buffer);
        const result = detectPitch(buffer, ctx.sampleRate, a4);
        readingsRef.current.push(result);
        if (readingsRef.current.length > 10) readingsRef.current.shift();
        setPitch(medianFilter(readingsRef.current));
        rafRef.current = requestAnimationFrame(detect);
      };
      rafRef.current = requestAnimationFrame(detect);
    } catch {
      setMicPermission('denied');
    }
  }, [a4]);

  const stopMic = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks()?.forEach((t) => t.stop());
    streamRef.current = null;
    analyserRef.current = null;
    audioCtxRef.current?.close().catch(() => {});
    audioCtxRef.current = null;
    readingsRef.current = [];
    setPitch(null);
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (segment === 'tuner') startMic();
      return () => stopMic();
    }, [segment, startMic, stopMic])
  );

  // Find nearest string
  const nearestString = pitch
    ? tuning.strings.reduce((best, s, i) => {
        const diff = Math.abs(pitch.midi - s.midi);
        return diff < best.diff ? { idx: i, diff } : best;
      }, { idx: 0, diff: 999 })
    : null;

  const cents = pitch?.cents ?? 0;
  const inTune = Math.abs(cents) <= 5;
  const closeEnough = Math.abs(cents) <= 15;
  const centsColor = inTune ? '#4ADE80' : closeEnough ? palette.gold : palette.accent;

  // Drone
  const toggleDrone = useCallback(() => {
    if (droneIsPlaying) {
      droneEngine.stop();
      setDroneIsPlaying(false);
    } else {
      droneEngine.setA4(a4);
      droneEngine.start(drone.midi, drone.volume);
      setDroneIsPlaying(true);
    }
  }, [droneIsPlaying, drone, a4]);

  const updateDrone = useCallback((partial: Partial<DroneConfig>) => {
    setDrone((prev) => {
      const next = { ...prev, ...partial };
      saveDrone(next);
      if (droneIsPlaying && partial.midi !== undefined) {
        droneEngine.stop();
        droneEngine.setA4(a4);
        droneEngine.start(next.midi, next.volume);
      }
      if (droneIsPlaying && partial.volume !== undefined) {
        droneEngine.setVolume(next.volume);
      }
      return next;
    });
  }, [droneIsPlaying, a4]);

  const droneNote = NOTE_NAMES[drone.midi % 12] ?? 'C';
  const droneOctave = Math.floor(drone.midi / 12) - 1;
  const droneFreq = midiToFrequency(drone.midi, a4);

  const s = makeStyles(palette);

  return (
    <SafeAreaView style={[s.container, { backgroundColor: palette.background }]} edges={['top']}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={s.title}>Tuner</Text>
          {droneIsPlaying && segment !== 'drone' && (
            <Pressable
              style={[s.dronePill, { backgroundColor: palette.gold + '20' }]}
              onPress={() => { droneEngine.stop(); setDroneIsPlaying(false); }}
            >
              <Text style={{ color: palette.gold, fontSize: 12, fontFamily: FontFamilies.bodySemiBold }}>
                Drone {droneNote}{droneOctave}
              </Text>
            </Pressable>
          )}
        </View>

        <SegmentedButtons
          value={segment}
          onValueChange={(v) => setSegment(v as Segment)}
          buttons={[
            { value: 'tuner', label: 'Tuner' },
            { value: 'drone', label: 'Drone' },
          ]}
          style={{ marginBottom: Spacing.sm }}
        />

        {segment === 'tuner' && (
          <View>
            {/* Tuning selector */}
            <Pressable style={[s.chip, showTuningMenu && { borderColor: palette.gold }]} onPress={() => setShowTuningMenu(!showTuningMenu)}>
              <Text style={[s.chipText, { color: showTuningMenu ? palette.gold : palette.textSecondary }]}>
                {tuning.name} ({tuning.strings.map((st) => st.note.replace(/\d/g, '')).join(' ')})
              </Text>
            </Pressable>

            {showTuningMenu && (
              <View style={[s.card, { marginTop: 4, marginBottom: Spacing.xs }]}>
                {TUNING_PRESETS.map((t) => (
                  <Pressable
                    key={t.id}
                    style={{ paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: palette.hairline }}
                    onPress={() => {
                      setTuningId(t.id);
                      saveTunerConfig({ tuningId: t.id });
                      setShowTuningMenu(false);
                    }}
                  >
                    <Text style={{ color: tuningId === t.id ? palette.gold : palette.text, fontSize: 15, fontFamily: FontFamilies.bodyRegular }}>
                      {t.name}
                    </Text>
                    <Text style={{ color: palette.textSecondary, fontSize: 12, fontFamily: FontFamilies.bodyRegular }}>
                      {t.strings.map((st) => st.note).join(' ')}
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}

            {/* Needle gauge */}
            <View style={[s.heroCard, { backgroundColor: palette.surfaceRaised, alignItems: 'center', paddingVertical: Spacing.md }]}>
              <Svg width={280} height={150} viewBox="0 0 280 150">
                {/* Arc background */}
                <Path d="M 20 140 A 120 120 0 0 1 260 140" stroke={palette.hairline} strokeWidth={4} fill="none" />
                {/* Green zone (-5 to +5 cents = center 20%) */}
                <Path d="M 126 22 A 120 120 0 0 1 154 22" stroke="#4ADE8060" strokeWidth={6} fill="none" />

                {/* Tick marks */}
                {[-50, -40, -30, -20, -10, 0, 10, 20, 30, 40, 50].map((c) => {
                  const angle = ((c + 50) / 100) * Math.PI;
                  const x1 = 140 - 115 * Math.cos(angle);
                  const y1 = 140 - 115 * Math.sin(angle);
                  const x2 = 140 - 108 * Math.cos(angle);
                  const y2 = 140 - 108 * Math.sin(angle);
                  return <Line key={c} x1={x1} y1={y1} x2={x2} y2={y2} stroke={palette.textSecondary} strokeWidth={c === 0 ? 2 : 1} />;
                })}

                {/* Needle */}
                {pitch && (() => {
                  const clampedCents = Math.max(-50, Math.min(50, cents));
                  const angle = ((clampedCents + 50) / 100) * Math.PI;
                  const nx = 140 - 100 * Math.cos(angle);
                  const ny = 140 - 100 * Math.sin(angle);
                  return (
                    <G>
                      <Line x1={140} y1={140} x2={nx} y2={ny} stroke={centsColor} strokeWidth={2.5} strokeLinecap="round" />
                      <Circle cx={140} cy={140} r={6} fill={centsColor} />
                    </G>
                  );
                })()}
                {!pitch && <Circle cx={140} cy={140} r={6} fill={palette.textSecondary + '60'} />}
              </Svg>

              {/* Note readout */}
              {pitch ? (
                <View style={{ alignItems: 'center', marginTop: -8 }}>
                  <Text style={{ fontSize: 72, fontFamily: FontFamilies.displaySemiBold, color: palette.text }}>
                    {pitch.noteName}<Text style={{ fontSize: 36 }}>{pitch.octave}</Text>
                  </Text>
                  <Text style={{ fontSize: 15, fontFamily: FontFamilies.bodyRegular, color: centsColor }}>
                    {cents > 0 ? '+' : ''}{cents} cents · {pitch.frequency.toFixed(1)} Hz
                  </Text>
                  <Text style={{ fontSize: 13, fontFamily: FontFamilies.bodySemiBold, color: centsColor, marginTop: 2 }}>
                    {inTune ? 'In tune' : cents < 0 ? 'Flat' : 'Sharp'}
                  </Text>
                </View>
              ) : (
                <Text style={{ color: palette.textSecondary, fontSize: 15, fontFamily: FontFamilies.bodyRegular, marginTop: 8 }}>
                  {micPermission === 'granted' ? 'Play a string' : ''}
                </Text>
              )}
            </View>

            {/* Permission cards */}
            {micPermission === 'prompt' && Platform.OS === 'web' && (
              <View style={[s.card, { borderLeftWidth: 3, borderLeftColor: palette.gold }]}>
                <Text style={{ color: palette.text, fontSize: 15, fontFamily: FontFamilies.bodyRegular, marginBottom: 8 }}>
                  Allow microphone access to tune
                </Text>
                <Pressable style={[s.mainBtn, { backgroundColor: palette.gold }]} onPress={startMic}>
                  <MaterialDesignIcons name="microphone" size={20} color={palette.goldOnGold} />
                  <Text style={[s.mainBtnText, { color: palette.goldOnGold }]}>Allow microphone</Text>
                </Pressable>
              </View>
            )}
            {micPermission === 'denied' && Platform.OS !== 'web' && (
              <View style={[s.card, { borderLeftWidth: 3, borderLeftColor: palette.accent }]}>
                <Text style={{ color: palette.text, fontSize: 15, fontFamily: FontFamilies.bodyRegular }}>
                  The tuner works in the installed app and in the web preview.
                </Text>
              </View>
            )}

            {/* String buttons */}
            <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8, marginTop: Spacing.sm }}>
              {tuning.strings.map((str, i) => {
                const isNearest = nearestString?.idx === i && pitch !== null;
                return (
                  <Pressable
                    key={i}
                    style={[
                      s.stringBtn,
                      {
                        backgroundColor: isNearest ? palette.gold : palette.surfaceRaised,
                        borderColor: isNearest ? palette.gold : palette.hairline,
                      },
                    ]}
                    onPress={() => metronomeEngine.playReferenceTone(str.midi, 2, a4)}
                    accessibilityLabel={`Play ${str.note} reference tone`}
                  >
                    <Text style={[
                      s.stringBtnText,
                      { color: isNearest ? palette.goldOnGold : palette.text },
                    ]}>
                      {str.note.replace(/\d/g, '')}
                    </Text>
                    <Text style={{ fontSize: 10, color: isNearest ? palette.goldOnGold : palette.textSecondary }}>
                      {str.note.match(/\d/)?.[0]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        {segment === 'drone' && (
          <View>
            <View style={[s.heroCard, { backgroundColor: palette.surfaceRaised, alignItems: 'center' }]}>
              <Text style={{ fontSize: 72, fontFamily: FontFamilies.displaySemiBold, color: palette.text }}>
                {droneNote}{droneOctave}
              </Text>
              <Text style={{ fontSize: 15, color: palette.textSecondary, fontFamily: FontFamilies.bodyRegular }}>
                {droneFreq.toFixed(1)} Hz
              </Text>
            </View>

            {/* Note picker */}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center', marginBottom: Spacing.sm }}>
              {NOTE_NAMES.map((n, i) => (
                <Pressable
                  key={n}
                  style={[s.chip, drone.midi % 12 === i && { borderColor: palette.gold }]}
                  onPress={() => {
                    const oct = Math.floor(drone.midi / 12) - 1;
                    updateDrone({ midi: (oct + 1) * 12 + i });
                  }}
                >
                  <Text style={[s.chipText, { color: drone.midi % 12 === i ? palette.gold : palette.textSecondary }]}>{n}</Text>
                </Pressable>
              ))}
            </View>

            {/* Octave stepper */}
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, marginBottom: Spacing.sm }}>
              <Pressable
                style={s.stepBtn}
                onPress={() => droneOctave > 2 && updateDrone({ midi: drone.midi - 12 })}
                disabled={droneOctave <= 2}
              >
                <MaterialDesignIcons name="minus" size={18} color={palette.textSecondary} />
              </Pressable>
              <Text style={{ color: palette.text, fontSize: 18, fontFamily: FontFamilies.displaySemiBold }}>
                Octave {droneOctave}
              </Text>
              <Pressable
                style={s.stepBtn}
                onPress={() => drone.midi + 12 <= 72 && updateDrone({ midi: drone.midi + 12 })}
                disabled={drone.midi + 12 > 72}
              >
                <MaterialDesignIcons name="plus" size={18} color={palette.textSecondary} />
              </Pressable>
            </View>

            {/* Volume */}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: Spacing.sm }}>
              <MaterialDesignIcons name="volume-high" size={20} color={palette.textSecondary} />
              <View style={{ flex: 1 }}>
                <Slider
                  minimumValue={0}
                  maximumValue={1}
                  value={drone.volume}
                  onValueChange={(v: number) => updateDrone({ volume: v })}
                  minimumTrackTintColor={palette.gold}
                  maximumTrackTintColor={palette.hairline}
                  thumbTintColor={palette.gold}
                  step={0.05}
                />
              </View>
            </View>

            <Pressable
              style={[s.mainBtn, { backgroundColor: droneIsPlaying ? palette.surfaceRaised : palette.gold }]}
              onPress={toggleDrone}
            >
              <MaterialDesignIcons
                name={droneIsPlaying ? 'stop' : 'play'}
                size={24}
                color={droneIsPlaying ? palette.gold : palette.goldOnGold}
              />
              <Text style={[s.mainBtnText, { color: droneIsPlaying ? palette.gold : palette.goldOnGold }]}>
                {droneIsPlaying ? 'Stop Drone' : 'Start Drone'}
              </Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function makeStyles(p: Palette) {
  return StyleSheet.create({
    container: { flex: 1 },
    scroll: { paddingHorizontal: Spacing.sm, paddingBottom: Spacing.xl },
    title: { color: p.text, fontSize: 20, fontFamily: FontFamilies.bodySemiBold, marginTop: Spacing.xs, marginBottom: Spacing.xs },
    heroCard: {
      borderRadius: Radii.lg, padding: Spacing.sm, borderWidth: 1, borderColor: p.hairline, marginBottom: Spacing.sm,
    },
    card: {
      backgroundColor: p.surface, borderRadius: Radii.lg, padding: Spacing.sm,
      borderWidth: 1, borderColor: p.hairline, marginBottom: Spacing.sm,
    },
    chip: {
      backgroundColor: p.surfaceRaised, borderRadius: Radii.full,
      paddingVertical: 8, paddingHorizontal: 14,
      borderWidth: 1, borderColor: p.hairline, marginBottom: 4,
    },
    chipText: { fontSize: 14, fontFamily: FontFamilies.bodyMedium },
    stringBtn: {
      width: 44, height: 54, borderRadius: 22, alignItems: 'center', justifyContent: 'center',
      borderWidth: 1,
    },
    stringBtnText: { fontSize: 16, fontFamily: FontFamilies.bodySemiBold },
    mainBtn: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
      height: 52, borderRadius: Radii.md, paddingHorizontal: Spacing.md,
    },
    mainBtnText: { fontSize: 16, fontFamily: FontFamilies.bodySemiBold },
    stepBtn: {
      width: 36, height: 36, borderRadius: 18, backgroundColor: p.surfaceRaised,
      alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: p.hairline,
    },
    dronePill: {
      paddingVertical: 4, paddingHorizontal: 10, borderRadius: Radii.full,
    },
  });
}
