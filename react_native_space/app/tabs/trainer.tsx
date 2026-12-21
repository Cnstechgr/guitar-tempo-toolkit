import React, { useState, useCallback, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SegmentedButtons } from 'react-native-paper';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import Slider from '@react-native-community/slider';
import { useSettings } from '@/context/SettingsContext';
import { useMetronome } from '@/context/MetronomeContext';
import { usePracticeLog } from '@/context/PracticeLogContext';
import { FontFamilies, Spacing, Radii, BPM_MIN, BPM_MAX, type Palette } from '@/constants/theme';
import { loadSpeedTrainer, saveSpeedTrainer, loadGapTrainer, saveGapTrainer, DEFAULT_SPEED_TRAINER, DEFAULT_GAP_TRAINER, DEFAULT_PRACTICE_TIMER, loadPracticeTimer, savePracticeTimer } from '@/services/storage';
import type { SpeedTrainerConfig, GapTrainerConfig } from '@/types';
import Svg, { Rect } from 'react-native-svg';

type Segment = 'speed' | 'gap' | 'practice';

export default function TrainerScreen() {
  const { palette } = useSettings();
  const {
    config, isPlaying, currentBar, currentBpm, phase,
    startMetronome, stopMetronome, updateConfig,
  } = useMetronome();
  const { log, addSeconds, todayMinutes, weekMinutes, streak } = usePracticeLog();
  const [segment, setSegment] = useState<Segment>('speed');

  // Speed trainer state
  const [speed, setSpeed] = useState<SpeedTrainerConfig>(DEFAULT_SPEED_TRAINER);
  const [speedLoaded, setSpeedLoaded] = useState(false);

  // Gap trainer state
  const [gap, setGap] = useState<GapTrainerConfig>(DEFAULT_GAP_TRAINER);
  const [gapLoaded, setGapLoaded] = useState(false);

  // Practice timer
  const [timerMinutes, setTimerMinutes] = useState(DEFAULT_PRACTICE_TIMER.minutes);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerElapsed, setTimerElapsed] = useState(0); // seconds
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastSave = useRef(0);

  useEffect(() => {
    loadSpeedTrainer().then((s) => { setSpeed(s); setSpeedLoaded(true); });
    loadGapTrainer().then((g) => { setGap(g); setGapLoaded(true); });
    loadPracticeTimer().then((t) => setTimerMinutes(t.minutes));
  }, []);

  // Practice timer interval
  useEffect(() => {
    if (timerRunning) {
      const start = Date.now() - timerElapsed * 1000;
      timerRef.current = setInterval(() => {
        const elapsed = Math.floor((Date.now() - start) / 1000);
        setTimerElapsed(elapsed);
        // Save every 10 seconds
        if (elapsed - lastSave.current >= 10) {
          addSeconds(elapsed - lastSave.current);
          lastSave.current = elapsed;
        }
        if (elapsed >= timerMinutes * 60) {
          setTimerRunning(false);
          addSeconds(elapsed - lastSave.current);
          lastSave.current = 0;
        }
      }, 250);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [timerRunning]);

  const updateSpeed = useCallback((partial: Partial<SpeedTrainerConfig>) => {
    setSpeed((prev) => {
      const next = { ...prev, ...partial };
      saveSpeedTrainer(next);
      return next;
    });
  }, []);

  const updateGap = useCallback((partial: Partial<GapTrainerConfig>) => {
    setGap((prev) => {
      const next = { ...prev, ...partial };
      saveGapTrainer(next);
      return next;
    });
  }, []);

  const startSpeedTrainer = useCallback(() => {
    if (speed.targetBpm <= speed.startBpm) return;
    startMetronome('speed', {
      startBpm: speed.startBpm,
      targetBpm: speed.targetBpm,
      increment: speed.increment,
      barsPerStep: speed.barsPerStep,
      bpm: speed.startBpm,
    });
  }, [speed, startMetronome]);

  const startGapTrainer = useCallback(() => {
    startMetronome('gap', {
      playBars: gap.playBars,
      muteBars: gap.muteBars,
    });
  }, [gap, startMetronome]);

  const s = makeStyles(palette);
  const totalSteps = speed.targetBpm > speed.startBpm
    ? Math.ceil((speed.targetBpm - speed.startBpm) / speed.increment) + 1
    : 1;
  const currentStep = isPlaying && segment === 'speed' ? Math.ceil((currentBpm - speed.startBpm) / speed.increment) + 1 : 0;
  const progress = speed.targetBpm > speed.startBpm
    ? (currentBpm - speed.startBpm) / (speed.targetBpm - speed.startBpm)
    : 0;

  const timerTotal = timerMinutes * 60;
  const timerRemaining = Math.max(0, timerTotal - timerElapsed);
  const timerMin = Math.floor(timerRemaining / 60);
  const timerSec = timerRemaining % 60;

  // Practice chart data (last 30 days)
  const chartData = (() => {
    const days: { key: string; label: string; minutes: number }[] = [];
    const now = new Date();
    for (let i = 29; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const label = `${d.getMonth() + 1}/${d.getDate()}`;
      days.push({ key, label, minutes: Math.floor((log[key] ?? 0) / 60) });
    }
    return days;
  })();
  const maxMinutes = Math.max(...chartData.map((d) => d.minutes), 1);
  const hasData = chartData.some((d) => d.minutes > 0);

  return (
    <SafeAreaView style={[s.container, { backgroundColor: palette.background }]} edges={['top']}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <Text style={s.title}>Trainer</Text>

        <SegmentedButtons
          value={segment}
          onValueChange={(v) => setSegment(v as Segment)}
          buttons={[
            { value: 'speed', label: 'Speed' },
            { value: 'gap', label: 'Gap' },
            { value: 'practice', label: 'Practice' },
          ]}
          style={{ marginBottom: Spacing.sm }}
        />

        {segment === 'speed' && (
          <View>
            <View style={[s.heroCard, { backgroundColor: palette.surfaceRaised }]}>
              <Text style={[s.heroValue, { color: palette.text }]}>
                {isPlaying ? currentBpm : speed.startBpm}
              </Text>
              <Text style={[s.heroLabel, { color: palette.textSecondary }]}>BPM</Text>
              {isPlaying && (
                <Text style={[s.stepLabel, { color: palette.gold }]}>Step {currentStep} of {totalSteps}</Text>
              )}
            </View>

            {/* Progress bar */}
            <View style={[s.progressTrack, { backgroundColor: palette.hairline }]}>
              <View style={[s.progressFill, { backgroundColor: palette.gold, width: `${Math.min(progress * 100, 100)}%` }]} />
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: Spacing.sm }}>
              <Text style={[s.caption, { color: palette.textSecondary }]}>{speed.startBpm}</Text>
              <Text style={[s.caption, { color: palette.textSecondary }]}>{speed.targetBpm}</Text>
            </View>

            <StepperRow label="Start BPM" value={speed.startBpm} min={BPM_MIN} max={BPM_MAX}
              onChange={(v) => updateSpeed({ startBpm: v })} palette={palette} />
            <StepperRow label="Target BPM" value={speed.targetBpm} min={BPM_MIN} max={BPM_MAX}
              onChange={(v) => updateSpeed({ targetBpm: v })} palette={palette}
              error={speed.targetBpm <= speed.startBpm ? 'Target must be higher than start' : undefined} />
            <StepperRow label="Increment" value={speed.increment} min={1} max={20}
              onChange={(v) => updateSpeed({ increment: v })} palette={palette} />
            <StepperRow label="Bars per step" value={speed.barsPerStep} min={1} max={32}
              onChange={(v) => updateSpeed({ barsPerStep: v })} palette={palette} />

            <Text style={[s.caption, { color: palette.textSecondary, marginVertical: 8 }]}>
              Using {config.beats}/{config.noteValue} · {config.subdivision} · {config.sound}
            </Text>

            <Pressable
              style={[s.mainBtn, { backgroundColor: isPlaying ? palette.surfaceRaised : palette.gold }]}
              onPress={isPlaying ? stopMetronome : startSpeedTrainer}
            >
              <MaterialDesignIcons name={isPlaying ? 'stop' : 'play'} size={24}
                color={isPlaying ? palette.gold : palette.goldOnGold} />
              <Text style={[s.mainBtnText, { color: isPlaying ? palette.gold : palette.goldOnGold }]}>
                {isPlaying ? 'Stop' : 'Start'}
              </Text>
            </Pressable>
          </View>
        )}

        {segment === 'gap' && (
          <View>
            <View style={[
              s.heroCard,
              {
                backgroundColor: phase === 'mute' ? palette.background : palette.surfaceRaised,
                borderColor: phase === 'mute' ? palette.hairline : palette.gold,
                borderStyle: phase === 'mute' ? 'dashed' : 'solid',
              },
            ]}>
              <Text style={[s.heroValue, { color: phase === 'mute' ? palette.textSecondary : palette.gold, fontSize: 48 }]}>
                {isPlaying ? (phase === 'mute' ? 'SILENT' : 'PLAY') : 'READY'}
              </Text>
              {isPlaying && phase === 'mute' && (
                <Text style={[s.heroLabel, { color: palette.textSecondary }]}>Keep time</Text>
              )}
            </View>

            <StepperRow label="Play bars" value={gap.playBars} min={1} max={16}
              onChange={(v) => updateGap({ playBars: v })} palette={palette} />
            <StepperRow label="Mute bars" value={gap.muteBars} min={1} max={16}
              onChange={(v) => updateGap({ muteBars: v })} palette={palette} />

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginVertical: Spacing.xs }}>
              <Pressable style={s.tempoBtn} onPress={() => updateConfig({ bpm: Math.max(BPM_MIN, config.bpm - 1) })}>
                <Text style={[s.tempoBtnText, { color: palette.textSecondary }]}>-1</Text>
              </Pressable>
              <Text style={[s.bpmInline, { color: palette.text }]}>{config.bpm} BPM</Text>
              <Pressable style={s.tempoBtn} onPress={() => updateConfig({ bpm: Math.min(BPM_MAX, config.bpm + 1) })}>
                <Text style={[s.tempoBtnText, { color: palette.textSecondary }]}>+1</Text>
              </Pressable>
            </View>

            <Pressable
              style={[s.mainBtn, { backgroundColor: isPlaying ? palette.surfaceRaised : palette.gold }]}
              onPress={isPlaying ? stopMetronome : startGapTrainer}
            >
              <MaterialDesignIcons name={isPlaying ? 'stop' : 'play'} size={24}
                color={isPlaying ? palette.gold : palette.goldOnGold} />
              <Text style={[s.mainBtnText, { color: isPlaying ? palette.gold : palette.goldOnGold }]}>
                {isPlaying ? 'Stop' : 'Start'}
              </Text>
            </Pressable>
          </View>
        )}

        {segment === 'practice' && (
          <View>
            {/* Timer */}
            <View style={[s.heroCard, { backgroundColor: palette.surfaceRaised, alignItems: 'center' }]}>
              <Text style={[s.timerValue, { color: palette.text }]}>
                {String(timerMin).padStart(2, '0')}:{String(timerSec).padStart(2, '0')}
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginTop: Spacing.xs }}>
                {[5, 10, 15, 20, 30, 45, 60].map((m) => (
                  <Pressable
                    key={m}
                    style={[s.chip, timerMinutes === m && { borderColor: palette.gold }]}
                    onPress={() => { setTimerMinutes(m); setTimerElapsed(0); savePracticeTimer({ minutes: m }); }}
                  >
                    <Text style={[s.chipText, { color: timerMinutes === m ? palette.gold : palette.textSecondary }]}>
                      {m}m
                    </Text>
                  </Pressable>
                ))}
              </View>
              <View style={{ flexDirection: 'row', gap: Spacing.xs, marginTop: Spacing.sm }}>
                <Pressable
                  style={[s.mainBtn, { backgroundColor: timerRunning ? palette.accent : palette.gold, flex: 1 }]}
                  onPress={() => {
                    if (timerRunning) {
                      setTimerRunning(false);
                      addSeconds(timerElapsed - lastSave.current);
                      lastSave.current = 0;
                    } else {
                      lastSave.current = timerElapsed;
                      setTimerRunning(true);
                    }
                  }}
                >
                  <Text style={[s.mainBtnText, { color: palette.goldOnGold }]}>
                    {timerRunning ? 'Pause' : timerElapsed > 0 ? 'Resume' : 'Start'}
                  </Text>
                </Pressable>
                {timerElapsed > 0 && (
                  <Pressable
                    style={[s.mainBtn, { backgroundColor: palette.surfaceRaised }]}
                    onPress={() => { setTimerRunning(false); setTimerElapsed(0); lastSave.current = 0; }}
                  >
                    <Text style={[s.mainBtnText, { color: palette.textSecondary }]}>Reset</Text>
                  </Pressable>
                )}
              </View>
            </View>

            {/* Stats */}
            <View style={[s.card, { flexDirection: 'row', justifyContent: 'space-around' }]}>
              <StatItem label="Today" value={`${todayMinutes} min`} palette={palette} />
              <StatItem label="This week" value={weekMinutes >= 60 ? `${Math.floor(weekMinutes / 60)}h ${weekMinutes % 60}m` : `${weekMinutes} min`} palette={palette} />
              <StatItem label="Streak" value={`${streak} days`} palette={palette} />
            </View>

            {/* Chart */}
            <View style={[s.card, { padding: Spacing.xs }]}>
              <Text style={[s.caption, { color: palette.textSecondary, marginBottom: 8 }]}>LAST 30 DAYS</Text>
              <Svg width="100%" height={120} viewBox="0 0 300 120">
                {chartData.map((d, i) => {
                  const barH = hasData ? (d.minutes / maxMinutes) * 100 : 15 + Math.sin(i * 0.5) * 10;
                  const isToday = i === 29;
                  return (
                    <Rect
                      key={d.key}
                      x={i * 10}
                      y={110 - barH}
                      width={8}
                      height={barH}
                      rx={2}
                      fill={isToday ? palette.gold : hasData ? palette.textSecondary + '60' : palette.textSecondary + '26'}
                    />
                  );
                })}
              </Svg>
              {!hasData && (
                <Text style={[s.emptyText, { color: palette.textSecondary }]}>
                  Your practice minutes will appear here
                </Text>
              )}
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function StepperRow({ label, value, min, max, onChange, palette, error }: {
  label: string; value: number; min: number; max: number;
  onChange: (v: number) => void; palette: Palette; error?: string;
}) {
  return (
    <View style={{ marginBottom: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ color: palette.text, fontSize: 15, fontFamily: FontFamilies.bodyRegular }}>{label}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Pressable
            style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: palette.surfaceRaised, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: palette.hairline, opacity: value <= min ? 0.4 : 1 }}
            onPress={() => value > min && onChange(value - 1)}
            disabled={value <= min}
          >
            <MaterialDesignIcons name="minus" size={18} color={palette.textSecondary} />
          </Pressable>
          <Text style={{ color: palette.text, fontSize: 18, fontFamily: FontFamilies.displaySemiBold, minWidth: 36, textAlign: 'center' }}>
            {value}
          </Text>
          <Pressable
            style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: palette.surfaceRaised, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: palette.hairline, opacity: value >= max ? 0.4 : 1 }}
            onPress={() => value < max && onChange(value + 1)}
            disabled={value >= max}
          >
            <MaterialDesignIcons name="plus" size={18} color={palette.textSecondary} />
          </Pressable>
        </View>
      </View>
      {error ? <Text style={{ color: palette.accent, fontSize: 12, fontFamily: FontFamilies.bodyRegular, marginTop: 2 }}>{error}</Text> : null}
    </View>
  );
}

function StatItem({ label, value, palette }: { label: string; value: string; palette: Palette }) {
  return (
    <View style={{ alignItems: 'center' }}>
      <Text style={{ color: palette.text, fontSize: 16, fontFamily: FontFamilies.bodySemiBold }}>{value}</Text>
      <Text style={{ color: palette.textSecondary, fontSize: 11, fontFamily: FontFamilies.bodyMedium, textTransform: 'uppercase', letterSpacing: 0.6 }}>{label}</Text>
    </View>
  );
}

function makeStyles(p: Palette) {
  return StyleSheet.create({
    container: { flex: 1 },
    scroll: { paddingHorizontal: Spacing.sm, paddingBottom: Spacing.xl },
    title: { color: p.text, fontSize: 20, fontFamily: FontFamilies.bodySemiBold, marginTop: Spacing.xs, marginBottom: Spacing.xs },
    heroCard: {
      borderRadius: Radii.lg, padding: Spacing.md, alignItems: 'center',
      borderWidth: 1, borderColor: p.hairline, marginBottom: Spacing.sm,
    },
    heroValue: { fontSize: 72, fontFamily: FontFamilies.displaySemiBold },
    heroLabel: { fontSize: 14, fontFamily: FontFamilies.bodyMedium },
    stepLabel: { fontSize: 14, fontFamily: FontFamilies.bodySemiBold, marginTop: 4 },
    progressTrack: { height: 6, borderRadius: 3, marginBottom: 4 },
    progressFill: { height: 6, borderRadius: 3 },
    caption: { fontSize: 12, fontFamily: FontFamilies.bodyMedium, letterSpacing: 0.6, textTransform: 'uppercase' },
    mainBtn: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
      height: 52, borderRadius: Radii.md, paddingHorizontal: Spacing.md, marginTop: Spacing.xs,
    },
    mainBtnText: { fontSize: 16, fontFamily: FontFamilies.bodySemiBold },
    tempoBtn: {
      width: 36, height: 36, borderRadius: 18, backgroundColor: p.surfaceRaised,
      alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: p.hairline,
    },
    tempoBtnText: { fontSize: 14, fontFamily: FontFamilies.bodySemiBold },
    bpmInline: { fontSize: 20, fontFamily: FontFamilies.displaySemiBold },
    card: {
      backgroundColor: p.surface, borderRadius: Radii.lg, padding: Spacing.sm,
      borderWidth: 1, borderColor: p.hairline, marginBottom: Spacing.sm,
    },
    chip: {
      backgroundColor: p.surfaceRaised, borderRadius: Radii.full,
      paddingVertical: 6, paddingHorizontal: 12,
      borderWidth: 1, borderColor: p.hairline,
    },
    chipText: { fontSize: 13, fontFamily: FontFamilies.bodyMedium },
    timerValue: { fontSize: 64, fontFamily: FontFamilies.displaySemiBold },
    emptyText: { fontSize: 13, fontFamily: FontFamilies.bodyRegular, textAlign: 'center', marginTop: 4 },
  });
}
