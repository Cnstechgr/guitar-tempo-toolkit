import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Switch, Platform, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import Constants from 'expo-constants';
import { useSettings } from '@/context/SettingsContext';
import { usePracticeLog } from '@/context/PracticeLogContext';
import { FontFamilies, Spacing, Radii, type Palette } from '@/constants/theme';

export default function SettingsScreen() {
  const { palette, settings, updateSettings, resetAll } = useSettings();
  const { resetLog } = usePracticeLog();
  const router = useRouter();

  const confirmReset = useCallback((title: string, msg: string, action: () => void) => {
    if (Platform.OS === 'web') {
      if (window.confirm(`${title}\n${msg}`)) action();
    } else {
      Alert.alert(title, msg, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Reset', style: 'destructive', onPress: action },
      ]);
    }
  }, []);

  const s = makeStyles(palette);

  return (
    <SafeAreaView style={[s.container, { backgroundColor: palette.background }]} edges={['top']}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <Text style={s.title}>Settings</Text>

        {/* Appearance */}
        <Text style={s.sectionTitle}>APPEARANCE</Text>
        <SettingRow
          label="Dark theme"
          palette={palette}
          right={
            <Switch
              value={settings.theme === 'dark'}
              onValueChange={(v) => updateSettings({ theme: v ? 'dark' : 'light' })}
              trackColor={{ true: palette.gold, false: palette.hairline }}
              thumbColor={palette.surfaceRaised}
            />
          }
        />

        {/* Metronome */}
        <Text style={s.sectionTitle}>METRONOME</Text>
        <StepperRow
          label="Default BPM on launch"
          value={settings.defaultBpm}
          min={20}
          max={300}
          onChange={(v) => updateSettings({ defaultBpm: v })}
          palette={palette}
        />
        <SettingRow
          label="Count-in bars"
          palette={palette}
          right={
            <View style={{ flexDirection: 'row', gap: 4 }}>
              {([0, 1, 2, 4] as const).map((n) => (
                <Pressable
                  key={n}
                  style={[
                    s.segBtn,
                    settings.countInBars === n && { backgroundColor: palette.gold },
                  ]}
                  onPress={() => updateSettings({ countInBars: n })}
                >
                  <Text style={[
                    s.segBtnText,
                    { color: settings.countInBars === n ? palette.goldOnGold : palette.textSecondary },
                  ]}>
                    {n === 0 ? 'Off' : String(n)}
                  </Text>
                </Pressable>
              ))}
            </View>
          }
        />
        {Platform.OS !== 'web' && (
          <SettingRow
            label="Haptic feedback on beats"
            palette={palette}
            right={
              <Switch
                value={settings.haptics}
                onValueChange={(v) => updateSettings({ haptics: v })}
                trackColor={{ true: palette.gold, false: palette.hairline }}
                thumbColor={palette.surfaceRaised}
              />
            }
          />
        )}
        <SettingRow
          label="Flash screen on downbeat"
          palette={palette}
          right={
            <Switch
              value={settings.flashDownbeat}
              onValueChange={(v) => updateSettings({ flashDownbeat: v })}
              trackColor={{ true: palette.gold, false: palette.hairline }}
              thumbColor={palette.surfaceRaised}
            />
          }
        />

        {/* Fretboard */}
        <Text style={s.sectionTitle}>FRETBOARD</Text>
        <SettingRow
          label="Left-handed"
          subtitle="Mirrors scale and chord diagrams"
          palette={palette}
          right={
            <Switch
              value={settings.leftHanded}
              onValueChange={(v) => updateSettings({ leftHanded: v })}
              trackColor={{ true: palette.gold, false: palette.hairline }}
              thumbColor={palette.surfaceRaised}
            />
          }
        />

        {/* Tuner */}
        <Text style={s.sectionTitle}>TUNER</Text>
        <StepperRow
          label="A4 reference"
          value={settings.a4}
          min={432}
          max={446}
          onChange={(v) => updateSettings({ a4: v })}
          palette={palette}
          suffix=" Hz"
        />

        {/* Data */}
        <Text style={s.sectionTitle}>DATA</Text>
        <Pressable
          style={s.actionRow}
          onPress={() => confirmReset('Reset practice history', 'This will clear all practice data. This cannot be undone.', resetLog)}
        >
          <Text style={[s.actionText, { color: palette.accent }]}>Reset practice history</Text>
        </Pressable>
        <Pressable
          style={s.actionRow}
          onPress={() => confirmReset('Reset all settings', 'This will restore all settings to defaults.', resetAll)}
        >
          <Text style={[s.actionText, { color: palette.accent }]}>Reset all settings</Text>
        </Pressable>

        {/* About */}
        <Text style={s.sectionTitle}>ABOUT</Text>
        <SettingRow
          label="Guitar Tempo Toolkit"
          subtitle={`Version ${Constants.expoConfig?.version ?? '1.0.0'}`}
          palette={palette}
        />
        <SettingRow label="Licence: MIT" palette={palette} />
        <Pressable
          style={s.actionRow}
          onPress={() => router.push('/licenses')}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flex: 1 }}>
            <Text style={[s.actionText, { color: palette.text }]}>Open-source licences</Text>
            <MaterialDesignIcons name="chevron-right" size={20} color={palette.textSecondary} />
          </View>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

function SettingRow({ label, subtitle, palette, right }: { label: string; subtitle?: string; palette: Palette; right?: React.ReactNode }) {
  return (
    <View style={{
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: palette.hairline,
    }}>
      <View style={{ flex: 1, marginRight: 8 }}>
        <Text style={{ color: palette.text, fontSize: 15, fontFamily: FontFamilies.bodyRegular }}>{label}</Text>
        {subtitle ? <Text style={{ color: palette.textSecondary, fontSize: 12, fontFamily: FontFamilies.bodyRegular, marginTop: 2 }}>{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  );
}

function StepperRow({ label, value, min, max, onChange, palette, suffix }: {
  label: string; value: number; min: number; max: number;
  onChange: (v: number) => void; palette: Palette; suffix?: string;
}) {
  return (
    <View style={{
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: palette.hairline,
    }}>
      <Text style={{ color: palette.text, fontSize: 15, fontFamily: FontFamilies.bodyRegular }}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Pressable
          style={[localStyles.stepBtn, { backgroundColor: palette.surfaceRaised, borderColor: palette.hairline, opacity: value <= min ? 0.4 : 1 }]}
          onPress={() => value > min && onChange(value - 1)}
          disabled={value <= min}
        >
          <MaterialDesignIcons name="minus" size={16} color={palette.textSecondary} />
        </Pressable>
        <Text style={{ color: palette.text, fontSize: 16, fontFamily: FontFamilies.displaySemiBold, minWidth: 36, textAlign: 'center' }}>
          {value}{suffix ?? ''}
        </Text>
        <Pressable
          style={[localStyles.stepBtn, { backgroundColor: palette.surfaceRaised, borderColor: palette.hairline, opacity: value >= max ? 0.4 : 1 }]}
          onPress={() => value < max && onChange(value + 1)}
          disabled={value >= max}
        >
          <MaterialDesignIcons name="plus" size={16} color={palette.textSecondary} />
        </Pressable>
      </View>
    </View>
  );
}

const localStyles = StyleSheet.create({
  stepBtn: {
    width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1,
  },
});

function makeStyles(p: Palette) {
  return StyleSheet.create({
    container: { flex: 1 },
    scroll: { paddingHorizontal: Spacing.sm, paddingBottom: Spacing.xl },
    title: { color: p.text, fontSize: 20, fontFamily: FontFamilies.bodySemiBold, marginTop: Spacing.xs, marginBottom: Spacing.sm },
    sectionTitle: {
      color: p.textSecondary, fontSize: 12, fontFamily: FontFamilies.bodyMedium,
      letterSpacing: 0.6, textTransform: 'uppercase',
      marginTop: Spacing.md, marginBottom: Spacing.xxs,
    },
    segBtn: {
      paddingVertical: 6, paddingHorizontal: 10, borderRadius: Radii.sm,
      backgroundColor: p.surfaceRaised, borderWidth: 1, borderColor: p.hairline,
    },
    segBtnText: { fontSize: 13, fontFamily: FontFamilies.bodyMedium },
    actionRow: {
      paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: p.hairline,
    },
    actionText: { fontSize: 15, fontFamily: FontFamilies.bodyRegular },
  });
}
