import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, Pressable, ScrollView, useWindowDimensions, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Slider from '@react-native-community/slider';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { useSettings } from '@/context/SettingsContext';
import { useMetronome } from '@/context/MetronomeContext';

import {
  FontFamilies, Spacing, Radii, BPM_MIN, BPM_MAX,
  getTempoMarking, SOUND_OPTIONS, SUBDIVISION_OPTIONS, TIME_SIG_PRESETS,
} from '@/constants/theme';
import type { Palette } from '@/constants/theme';
import type { AccentLevel, SoundType, SubdivisionType, NoteValue } from '@/types';
import { metronomeEngine } from '@/services/metronomeEngine';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';

export default function MetronomeScreen() {
  const { palette, settings, updateSettings } = useSettings();
  const {
    config, updateConfig, isPlaying, currentBeat, currentSub,
    phase, currentBpm, toggleMetronome, startMetronome, stopMetronome,
  } = useMetronome();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const compactWidth = Math.min(width, 500);

  // Keep screen awake while playing
  const keepAwakeActive = useRef(false);
  useEffect(() => {
    if (isPlaying) {
      activateKeepAwakeAsync('metronome').then(() => { keepAwakeActive.current = true; }).catch(() => {});
    } else if (keepAwakeActive.current) {
      try { deactivateKeepAwake('metronome'); } catch {}
      keepAwakeActive.current = false;
    }
    return () => {
      if (keepAwakeActive.current) {
        try { deactivateKeepAwake('metronome'); } catch {}
        keepAwakeActive.current = false;
      }
    };
  }, [isPlaying]);

  // Tap tempo
  const tapsRef = useRef<number[]>([]);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Flash overlay
  const [showFlash, setShowFlash] = useState(false);
  useEffect(() => {
    if (isPlaying && currentBeat === 0 && currentSub === 0 && settings.flashDownbeat) {
      setShowFlash(true);
      const t = setTimeout(() => setShowFlash(false), 150);
      return () => clearTimeout(t);
    }
  }, [isPlaying, currentBeat, currentSub, settings.flashDownbeat]);

  // Haptics
  useEffect(() => {
    if (!isPlaying || !settings.haptics || Platform.OS === 'web') return;
    if (currentSub !== 0) return;
    const doHaptic = async () => {
      try {
        const Haptics = await import('expo-haptics');
        if (currentBeat === 0) {
          await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        } else {
          await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }
      } catch {}
    };
    doHaptic();
  }, [isPlaying, currentBeat, currentSub, settings.haptics]);

  // BPM edit dialog
  const [showBpmInput, setShowBpmInput] = useState(false);
  const [bpmText, setBpmText] = useState('');

  // Time sig menu
  const [showTimeSig, setShowTimeSig] = useState(false);
  // Subdivision menu
  const [showSubdiv, setShowSubdiv] = useState(false);
  // Sound menu
  const [showSound, setShowSound] = useState(false);
  // Count-in menu
  const [showCountIn, setShowCountIn] = useState(false);

  const handleTap = useCallback(() => {
    const now = Date.now();
    const taps = tapsRef.current;
    if (taps.length > 0 && now - (taps[taps.length - 1] ?? 0) > 2000) {
      taps.length = 0;
    }
    taps.push(now);
    if (taps.length > 8) taps.shift();
    if (taps.length >= 2) {
      const intervals: number[] = [];
      for (let i = 1; i < taps.length; i++) {
        intervals.push((taps[i] ?? 0) - (taps[i - 1] ?? 0));
      }
      const avg = intervals.reduce((a, b) => a + b, 0) / (intervals.length || 1);
      const bpm = Math.max(BPM_MIN, Math.min(BPM_MAX, Math.round(60000 / avg)));
      updateConfig({ bpm });
    }
    if (resetTimer.current) clearTimeout(resetTimer.current);
    resetTimer.current = setTimeout(() => { tapsRef.current = []; }, 3000);
  }, [updateConfig]);

  const handleBpmSubmit = useCallback(() => {
    const val = parseInt(bpmText, 10);
    if (!isNaN(val) && val >= BPM_MIN && val <= BPM_MAX) {
      updateConfig({ bpm: val });
    }
    setShowBpmInput(false);
  }, [bpmText, updateConfig]);

  const cycleAccent = useCallback((index: number) => {
    const current = config.accents[index] ?? 'normal';
    const next: AccentLevel = current === 'accent' ? 'normal' : current === 'normal' ? 'mute' : 'accent';
    const newAccents = [...config.accents];
    newAccents[index] = next;
    updateConfig({ accents: newAccents });
  }, [config.accents, updateConfig]);

  const handleTimeSig = useCallback((beats: number, noteValue: NoteValue) => {
    updateConfig({ beats, noteValue });
    setShowTimeSig(false);
  }, [updateConfig]);

  const s = makeStyles(palette);
  const tempoLabel = getTempoMarking(config.bpm);
  const timeSigLabel = `${config.beats}/${config.noteValue}`;
  const subdivLabel = SUBDIVISION_OPTIONS.find((o) => o.value === config.subdivision)?.label ?? 'Quarter';
  const soundLabel = SOUND_OPTIONS.find((o) => o.value === config.sound)?.label ?? 'Click';
  const countInLabel = settings.countInBars === 0 ? 'Off' : `${settings.countInBars} bars`;

  return (
    <SafeAreaView style={[s.container, { backgroundColor: palette.background }]} edges={['top']}>
      {/* Flash overlay */}
      {showFlash && (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: palette.gold, opacity: 0.25, zIndex: 100 }]} pointerEvents="none" />
      )}

      <ScrollView
        contentContainerStyle={[s.scroll, { maxWidth: compactWidth, alignSelf: 'center', width: '100%' }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View style={s.header}>
          <Text style={s.headerTitle}>Metronome</Text>
          <Pressable
            onPress={() => router.push('/presets')}
            style={s.headerButton}
            accessibilityLabel="Presets"
          >
            <MaterialDesignIcons name="playlist-music" size={24} color={palette.gold} />
          </Pressable>
        </View>

        {/* Count-in label */}
        {isPlaying && phase === 'countIn' && (
          <View style={[s.countInBanner, { backgroundColor: palette.gold + '1A' }]}>
            <Text style={[s.countInText, { color: palette.gold }]}>Count-in</Text>
          </View>
        )}

        {/* Beat indicator */}
        <View style={[s.card, { backgroundColor: palette.surfaceRaised }]}>
          <View style={s.beatRow}>
            {Array.from({ length: config.beats }).map((_, i) => {
              const accent = config.accents[i] ?? 'normal';
              const isActive = isPlaying && currentBeat === i && currentSub === 0;
              const dotSize = Math.min(Math.floor((compactWidth - 80 - (config.beats - 1) * 8) / config.beats), 36);
              const size = Math.max(dotSize, 20);
              return (
                <Pressable
                  key={i}
                  onPress={() => cycleAccent(i)}
                  accessibilityLabel={`Beat ${i + 1}, ${accent}`}
                  style={{ padding: 2 }}
                >
                  <View
                    style={[
                      s.beatDot,
                      {
                        width: size,
                        height: size,
                        borderRadius: size / 2,
                        backgroundColor: accent === 'accent'
                          ? isActive ? palette.gold : palette.gold + '80'
                          : accent === 'normal'
                            ? isActive ? palette.textSecondary : palette.hairline
                            : 'transparent',
                        borderWidth: accent === 'mute' ? 1.5 : 0,
                        borderColor: palette.hairline,
                        borderStyle: accent === 'mute' ? 'dashed' : 'solid',
                        transform: [{ scale: isActive ? 1.35 : 1 }],
                      },
                    ]}
                  >
                    {accent === 'mute' && (
                      <Text style={{ color: palette.textSecondary, fontSize: size * 0.5 }}>×</Text>
                    )}
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* BPM hero */}
        <Pressable onPress={() => { setBpmText(String(config.bpm)); setShowBpmInput(true); }} style={s.bpmHero}>
          <Text style={[s.bpmValue, { color: palette.text, fontSize: Math.min(width * 0.22, 88) }]}>
            {config.bpm}
          </Text>
          {tempoLabel ? (
            <Text style={[s.tempoLabel, { color: palette.gold }]}>{tempoLabel}</Text>
          ) : null}
        </Pressable>

        {/* BPM input dialog */}
        {showBpmInput && (
          <View style={[s.card, { marginBottom: Spacing.sm }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={[s.bpmInput, { borderColor: palette.gold, flex: 1 }]}>
                <Text
                  style={{ color: palette.text, fontSize: 20, fontFamily: FontFamilies.displaySemiBold, textAlign: 'center' }}
                >
                  {bpmText}
                </Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map((d) => (
                <Pressable
                  key={d}
                  style={[s.numKey, { backgroundColor: palette.surfaceRaised }]}
                  onPress={() => setBpmText((p) => (p + d).slice(0, 3))}
                >
                  <Text style={{ color: palette.text, fontSize: 18, fontFamily: FontFamilies.bodySemiBold }}>{d}</Text>
                </Pressable>
              ))}
              <Pressable
                style={[s.numKey, { backgroundColor: palette.surfaceRaised }]}
                onPress={() => setBpmText((p) => p.slice(0, -1))}
              >
                <MaterialDesignIcons name="backspace" size={18} color={palette.textSecondary} />
              </Pressable>
              <Pressable
                style={[s.numKey, { backgroundColor: palette.gold }]}
                onPress={handleBpmSubmit}
              >
                <MaterialDesignIcons name="check" size={18} color={palette.goldOnGold} />
              </Pressable>
            </View>
          </View>
        )}

        {/* Tempo controls: -5 -1 slider +1 +5 */}
        <View style={s.tempoRow}>
          <Pressable style={s.tempoBtn} onPress={() => updateConfig({ bpm: Math.max(BPM_MIN, config.bpm - 5) })} accessibilityLabel="Decrease BPM by 5">
            <Text style={[s.tempoBtnText, { color: palette.textSecondary }]}>-5</Text>
          </Pressable>
          <Pressable style={s.tempoBtn} onPress={() => updateConfig({ bpm: Math.max(BPM_MIN, config.bpm - 1) })} accessibilityLabel="Decrease BPM">
            <Text style={[s.tempoBtnText, { color: palette.textSecondary }]}>-1</Text>
          </Pressable>
          <View style={{ flex: 1 }}>
            <Slider
              minimumValue={BPM_MIN}
              maximumValue={BPM_MAX}
              value={config.bpm}
              onValueChange={(v: number) => updateConfig({ bpm: Math.round(v) })}
              minimumTrackTintColor={palette.gold}
              maximumTrackTintColor={palette.hairline}
              thumbTintColor={palette.gold}
              step={1}
            />
          </View>
          <Pressable style={s.tempoBtn} onPress={() => updateConfig({ bpm: Math.min(BPM_MAX, config.bpm + 1) })} accessibilityLabel="Increase BPM">
            <Text style={[s.tempoBtnText, { color: palette.textSecondary }]}>+1</Text>
          </Pressable>
          <Pressable style={s.tempoBtn} onPress={() => updateConfig({ bpm: Math.min(BPM_MAX, config.bpm + 5) })} accessibilityLabel="Increase BPM by 5">
            <Text style={[s.tempoBtnText, { color: palette.textSecondary }]}>+5</Text>
          </Pressable>
        </View>

        {/* Chip row */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: Spacing.sm }}>
          <View style={s.chipRow}>
            {/* Time signature */}
            <Pressable style={[s.chip, showTimeSig && s.chipSelected]} onPress={() => setShowTimeSig(!showTimeSig)}>
              <Text style={[s.chipText, { color: showTimeSig ? palette.gold : palette.textSecondary }]}>{timeSigLabel}</Text>
            </Pressable>
            {/* Subdivision */}
            <Pressable style={[s.chip, showSubdiv && s.chipSelected]} onPress={() => setShowSubdiv(!showSubdiv)}>
              <Text style={[s.chipText, { color: showSubdiv ? palette.gold : palette.textSecondary }]}>{subdivLabel}</Text>
            </Pressable>
            {/* Sound */}
            <Pressable style={[s.chip, showSound && s.chipSelected]} onPress={() => setShowSound(!showSound)}>
              <Text style={[s.chipText, { color: showSound ? palette.gold : palette.textSecondary }]}>{soundLabel}</Text>
            </Pressable>
            {/* Count-in */}
            <Pressable style={[s.chip, showCountIn && s.chipSelected]} onPress={() => setShowCountIn(!showCountIn)}>
              <Text style={[s.chipText, { color: showCountIn ? palette.gold : palette.textSecondary }]}>Count-in: {countInLabel}</Text>
            </Pressable>
          </View>
        </ScrollView>

        {/* Menus */}
        {showTimeSig && (
          <View style={[s.card, { marginBottom: Spacing.sm }]}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {TIME_SIG_PRESETS.map((ts) => (
                <Pressable
                  key={ts.label}
                  style={[
                    s.chip,
                    config.beats === ts.beats && config.noteValue === ts.noteValue && s.chipSelected,
                  ]}
                  onPress={() => handleTimeSig(ts.beats, ts.noteValue)}
                >
                  <Text style={[
                    s.chipText,
                    { color: config.beats === ts.beats && config.noteValue === ts.noteValue ? palette.gold : palette.textSecondary },
                  ]}>{ts.label}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}

        {showSubdiv && (
          <View style={[s.card, { marginBottom: Spacing.sm }]}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {SUBDIVISION_OPTIONS.map((opt) => (
                <Pressable
                  key={opt.value}
                  style={[s.chip, config.subdivision === opt.value && s.chipSelected]}
                  onPress={() => { updateConfig({ subdivision: opt.value }); setShowSubdiv(false); }}
                >
                  <Text style={[s.chipText, { color: config.subdivision === opt.value ? palette.gold : palette.textSecondary }]}>
                    {opt.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}

        {showSound && (
          <View style={[s.card, { marginBottom: Spacing.sm }]}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {SOUND_OPTIONS.map((opt) => (
                <Pressable
                  key={opt.value}
                  style={[s.chip, config.sound === opt.value && s.chipSelected]}
                  onPress={() => {
                    updateConfig({ sound: opt.value });
                    metronomeEngine.setConfig({ sound: opt.value });
                    metronomeEngine.playReferenceTone(69, 0.1);
                    setShowSound(false);
                  }}
                >
                  <Text style={[s.chipText, { color: config.sound === opt.value ? palette.gold : palette.textSecondary }]}>
                    {opt.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}

        {showCountIn && (
          <View style={[s.card, { marginBottom: Spacing.sm }]}>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {([0, 1, 2, 4] as const).map((n) => (
                <Pressable
                  key={n}
                  style={[s.chip, settings.countInBars === n && s.chipSelected]}
                  onPress={() => {
                    updateSettings({ countInBars: n });
                    setShowCountIn(false);
                  }}
                >
                  <Text style={[s.chipText, { color: settings.countInBars === n ? palette.gold : palette.textSecondary }]}>
                    {n === 0 ? 'Off' : `${n} bars`}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}

        {/* Volume */}
        <View style={s.volumeRow}>
          <MaterialDesignIcons name="volume-high" size={20} color={palette.textSecondary} />
          <View style={{ flex: 1 }}>
            <Slider
              minimumValue={0}
              maximumValue={1}
              value={config.volume}
              onValueChange={(v: number) => updateConfig({ volume: v })}
              minimumTrackTintColor={palette.gold}
              maximumTrackTintColor={palette.hairline}
              thumbTintColor={palette.gold}
              step={0.05}
            />
          </View>
        </View>

        {/* Bottom row: Tap, Play/Stop, Save */}
        <View style={s.bottomRow}>
          <Pressable
            style={({ pressed }) => [s.tapBtn, pressed && { opacity: 0.7 }]}
            onPress={handleTap}
            accessibilityLabel="Tap tempo"
          >
            <Text style={[s.tapBtnText, { color: palette.gold }]}>Tap</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              s.playBtn,
              { backgroundColor: isPlaying ? palette.surfaceRaised : palette.gold },
              pressed && { transform: [{ scale: 0.96 }] },
            ]}
            onPress={toggleMetronome}
            accessibilityLabel={isPlaying ? 'Stop metronome' : 'Start metronome'}
          >
            <MaterialDesignIcons
              name={isPlaying ? 'stop' : 'play'}
              size={36}
              color={isPlaying ? palette.gold : palette.goldOnGold}
            />
          </Pressable>

          <Pressable
            style={({ pressed }) => [s.tapBtn, pressed && { opacity: 0.7 }]}
            onPress={() => router.push('/presets')}
            accessibilityLabel="Save preset"
          >
            <Text style={[s.tapBtnText, { color: palette.gold }]}>Save</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function makeStyles(p: Palette) {
  return StyleSheet.create({
    container: { flex: 1 },
    scroll: { paddingHorizontal: Spacing.sm, paddingBottom: Spacing.xl },
    header: {
      flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
      paddingTop: Spacing.xs, paddingBottom: Spacing.xs,
    },
    headerTitle: {
      color: p.text, fontSize: 20, fontFamily: FontFamilies.bodySemiBold,
    },
    headerButton: {
      width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center',
    },
    countInBanner: {
      paddingVertical: 6, paddingHorizontal: 12, borderRadius: Radii.sm, marginBottom: Spacing.xs, alignItems: 'center',
    },
    countInText: { fontSize: 14, fontFamily: FontFamilies.bodySemiBold },
    card: {
      backgroundColor: p.surface, borderRadius: Radii.lg, padding: Spacing.sm,
      borderWidth: 1, borderColor: p.hairline, marginBottom: Spacing.sm,
    },
    beatRow: {
      flexDirection: 'row', justifyContent: 'center', alignItems: 'center',
      flexWrap: 'wrap', gap: 8, padding: 4,
    },
    beatDot: { alignItems: 'center', justifyContent: 'center' },
    bpmHero: { alignItems: 'center', paddingVertical: Spacing.xs },
    bpmValue: { fontFamily: FontFamilies.displaySemiBold, fontWeight: '600' },
    tempoLabel: {
      fontSize: 14, fontFamily: FontFamilies.bodyMedium, letterSpacing: 0.6,
      textTransform: 'uppercase', marginTop: -4,
    },
    bpmInput: {
      borderWidth: 2, borderRadius: Radii.md, padding: 12,
    },
    numKey: {
      width: 48, height: 44, borderRadius: Radii.sm, alignItems: 'center', justifyContent: 'center',
    },
    tempoRow: {
      flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: Spacing.sm,
    },
    tempoBtn: {
      width: 44, height: 44, borderRadius: 22, backgroundColor: p.surfaceRaised,
      alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: p.hairline,
    },
    tempoBtnText: { fontSize: 14, fontFamily: FontFamilies.bodySemiBold },
    chipRow: { flexDirection: 'row', gap: 8, paddingVertical: 4 },
    chip: {
      backgroundColor: p.surfaceRaised, borderRadius: Radii.full,
      paddingVertical: 8, paddingHorizontal: 14,
      borderWidth: 1, borderColor: p.hairline,
    },
    chipSelected: { borderColor: p.gold },
    chipText: { fontSize: 14, fontFamily: FontFamilies.bodyMedium },
    volumeRow: {
      flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: Spacing.sm,
    },
    bottomRow: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.md,
      paddingVertical: Spacing.sm,
    },
    tapBtn: {
      width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center',
      borderWidth: 1.5, borderColor: p.gold,
    },
    tapBtnText: { fontSize: 15, fontFamily: FontFamilies.bodySemiBold },
    playBtn: {
      width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center',
    },
  });
}
