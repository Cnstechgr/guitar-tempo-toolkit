import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, TextInput, Alert, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { useSettings } from '@/context/SettingsContext';
import { useMetronome } from '@/context/MetronomeContext';
import { usePresets } from '@/context/PresetsContext';
import { FontFamilies, Spacing, Radii, type Palette, SUBDIVISION_OPTIONS, SOUND_OPTIONS } from '@/constants/theme';
import type { Preset } from '@/types';

export default function PresetsScreen() {
  const { palette } = useSettings();
  const { config, updateConfig } = useMetronome();
  const { presets, addPreset, deletePreset, renamePreset, reorderPresets, clearSamples, hasSamples } = usePresets();
  const router = useRouter();

  const [showSave, setShowSave] = useState(false);
  const [saveName, setSaveName] = useState('');
  const [renameId, setRenameId] = useState<string | null>(null);
  const [renameName, setRenameName] = useState('');

  const handleLoad = useCallback((preset: Preset) => {
    updateConfig({
      bpm: preset.bpm,
      beats: preset.beats,
      noteValue: preset.noteValue,
      subdivision: preset.subdivision,
      accents: [...preset.accents],
      sound: preset.sound,
    });
    router.back();
  }, [updateConfig, router]);

  const handleSave = useCallback(() => {
    if (!saveName.trim()) return;
    addPreset(config, saveName.trim());
    setSaveName('');
    setShowSave(false);
  }, [saveName, config, addPreset]);

  const handleDelete = useCallback((id: string, name: string) => {
    if (Platform.OS === 'web') {
      if (window.confirm(`Delete "${name}"?`)) deletePreset(id);
    } else {
      Alert.alert('Delete preset', `Delete "${name}"?`, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => deletePreset(id) },
      ]);
    }
  }, [deletePreset]);

  const handleRename = useCallback(() => {
    if (renameId && renameName.trim()) {
      renamePreset(renameId, renameName.trim());
    }
    setRenameId(null);
    setRenameName('');
  }, [renameId, renameName, renamePreset]);

  const s = makeStyles(palette);

  return (
    <SafeAreaView style={[s.container, { backgroundColor: palette.background }]}>
      <ScrollView contentContainerStyle={s.scroll}>
        {/* Header */}
        <View style={s.header}>
          <Text style={s.title}>Presets</Text>
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            {hasSamples && (
              <Pressable onPress={clearSamples}>
                <Text style={{ color: palette.textSecondary, fontSize: 13, fontFamily: FontFamilies.bodyRegular }}>Clear samples</Text>
              </Pressable>
            )}
            <Pressable onPress={() => router.back()} style={s.closeBtn} accessibilityLabel="Close">
              <MaterialDesignIcons name="close" size={22} color={palette.textSecondary} />
            </Pressable>
          </View>
        </View>

        {/* Save dialog */}
        {showSave ? (
          <View style={s.card}>
            <Text style={[s.cardTitle, { color: palette.text }]}>Save current settings</Text>
            <TextInput
              style={[s.input, { borderColor: palette.gold, color: palette.text }]}
              placeholder="Preset name"
              placeholderTextColor={palette.textSecondary}
              value={saveName}
              onChangeText={setSaveName}
              autoFocus
              returnKeyType="done"
              onSubmitEditing={handleSave}
            />
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
              <Pressable style={[s.btn, { backgroundColor: palette.gold, flex: 1 }]} onPress={handleSave}>
                <Text style={[s.btnText, { color: palette.goldOnGold }]}>Save</Text>
              </Pressable>
              <Pressable style={[s.btn, { borderWidth: 1, borderColor: palette.hairline, flex: 1 }]} onPress={() => setShowSave(false)}>
                <Text style={[s.btnText, { color: palette.textSecondary }]}>Cancel</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <Pressable style={[s.btn, { backgroundColor: palette.gold, marginBottom: Spacing.sm }]} onPress={() => setShowSave(true)}>
            <MaterialDesignIcons name="content-save" size={18} color={palette.goldOnGold} />
            <Text style={[s.btnText, { color: palette.goldOnGold }]}>Save current settings</Text>
          </Pressable>
        )}

        {/* Rename dialog */}
        {renameId !== null && (
          <View style={s.card}>
            <Text style={[s.cardTitle, { color: palette.text }]}>Rename</Text>
            <TextInput
              style={[s.input, { borderColor: palette.gold, color: palette.text }]}
              value={renameName}
              onChangeText={setRenameName}
              autoFocus
              returnKeyType="done"
              onSubmitEditing={handleRename}
            />
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
              <Pressable style={[s.btn, { backgroundColor: palette.gold, flex: 1 }]} onPress={handleRename}>
                <Text style={[s.btnText, { color: palette.goldOnGold }]}>Save</Text>
              </Pressable>
              <Pressable style={[s.btn, { borderWidth: 1, borderColor: palette.hairline, flex: 1 }]} onPress={() => setRenameId(null)}>
                <Text style={[s.btnText, { color: palette.textSecondary }]}>Cancel</Text>
              </Pressable>
            </View>
          </View>
        )}

        {/* Preset list */}
        {presets.length === 0 ? (
          <View style={s.emptyState}>
            <View style={[s.emptyIcon, { backgroundColor: palette.gold + '20' }]}>
              <MaterialDesignIcons name="metronome" size={32} color={palette.gold} />
            </View>
            <Text style={[s.emptyText, { color: palette.textSecondary }]}>Save your first tempo</Text>
          </View>
        ) : (
          presets.map((preset, idx) => {
            const subdivLabel = SUBDIVISION_OPTIONS.find((o) => o.value === preset.subdivision)?.label ?? 'Quarter';
            const soundLabel = SOUND_OPTIONS.find((o) => o.value === preset.sound)?.label ?? 'Click';
            return (
              <Pressable
                key={preset.id}
                style={s.presetRow}
                onPress={() => handleLoad(preset)}
              >
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text style={[s.presetName, { color: palette.text }]}>{preset.name}</Text>
                    {preset.isSample && (
                      <View style={[s.sampleTag, { backgroundColor: palette.gold + '20' }]}>
                        <Text style={{ color: palette.gold, fontSize: 10, fontFamily: FontFamilies.bodyMedium }}>Sample</Text>
                      </View>
                    )}
                  </View>
                  <Text style={[s.presetSub, { color: palette.textSecondary }]}>
                    {preset.bpm} BPM · {preset.beats}/{preset.noteValue} · {subdivLabel} · {soundLabel}
                  </Text>
                  <View style={{ flexDirection: 'row', gap: 3, marginTop: 4 }}>
                    {preset.accents.map((a, i) => (
                      <View
                        key={i}
                        style={{
                          width: 8, height: 8, borderRadius: 4,
                          backgroundColor: a === 'accent' ? palette.gold : a === 'normal' ? palette.textSecondary + '60' : 'transparent',
                          borderWidth: a === 'mute' ? 1 : 0,
                          borderColor: palette.textSecondary + '40',
                        }}
                      />
                    ))}
                  </View>
                </View>
                <View style={{ flexDirection: 'row', gap: 2 }}>
                  {idx > 0 && (
                    <Pressable style={s.iconBtn} onPress={() => reorderPresets(idx, idx - 1)} accessibilityLabel="Move up">
                      <MaterialDesignIcons name="arrow-up" size={18} color={palette.textSecondary} />
                    </Pressable>
                  )}
                  {idx < presets.length - 1 && (
                    <Pressable style={s.iconBtn} onPress={() => reorderPresets(idx, idx + 1)} accessibilityLabel="Move down">
                      <MaterialDesignIcons name="arrow-down" size={18} color={palette.textSecondary} />
                    </Pressable>
                  )}
                  <Pressable style={s.iconBtn} onPress={() => { setRenameId(preset.id); setRenameName(preset.name); }} accessibilityLabel="Rename">
                    <MaterialDesignIcons name="pencil" size={16} color={palette.textSecondary} />
                  </Pressable>
                  <Pressable style={s.iconBtn} onPress={() => handleDelete(preset.id, preset.name)} accessibilityLabel="Delete">
                    <MaterialDesignIcons name="delete-outline" size={16} color={palette.accent} />
                  </Pressable>
                </View>
              </Pressable>
            );
          })
        )}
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
      paddingTop: Spacing.xs, paddingBottom: Spacing.sm,
    },
    title: { color: p.text, fontSize: 20, fontFamily: FontFamilies.bodySemiBold },
    closeBtn: {
      width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center',
    },
    card: {
      backgroundColor: p.surface, borderRadius: Radii.lg, padding: Spacing.sm,
      borderWidth: 1, borderColor: p.hairline, marginBottom: Spacing.sm,
    },
    cardTitle: { fontSize: 16, fontFamily: FontFamilies.bodySemiBold, marginBottom: 8 },
    input: {
      borderWidth: 1, borderRadius: Radii.md, padding: 12, fontSize: 16,
      fontFamily: FontFamilies.bodyRegular,
    },
    btn: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
      height: 44, borderRadius: Radii.md, paddingHorizontal: Spacing.sm,
    },
    btnText: { fontSize: 15, fontFamily: FontFamilies.bodySemiBold },
    presetRow: {
      flexDirection: 'row', alignItems: 'center',
      paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: p.hairline,
    },
    presetName: { fontSize: 16, fontFamily: FontFamilies.bodySemiBold },
    presetSub: { fontSize: 12, fontFamily: FontFamilies.bodyRegular, marginTop: 2 },
    sampleTag: {
      paddingVertical: 1, paddingHorizontal: 6, borderRadius: 4,
    },
    iconBtn: {
      width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center',
    },
    emptyState: { alignItems: 'center', paddingVertical: Spacing.xl },
    emptyIcon: {
      width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.sm,
    },
    emptyText: { fontSize: 15, fontFamily: FontFamilies.bodyRegular },
  });
}
