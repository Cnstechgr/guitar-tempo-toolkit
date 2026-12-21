import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { useSettings } from '@/context/SettingsContext';
import { FontFamilies, Spacing, Radii, type Palette } from '@/constants/theme';

const THIRD_PARTY = [
  { name: 'react-native', license: 'MIT', url: 'https://github.com/facebook/react-native' },
  { name: 'expo', license: 'MIT', url: 'https://github.com/expo/expo' },
  { name: 'react-native-paper', license: 'MIT', url: 'https://github.com/callstack/react-native-paper' },
  { name: 'react-native-svg', license: 'MIT', url: 'https://github.com/software-mansion/react-native-svg' },
  { name: '@react-native-async-storage/async-storage', license: 'MIT', url: 'https://github.com/react-native-async-storage/async-storage' },
  { name: 'expo-keep-awake', license: 'MIT', url: 'https://github.com/expo/expo' },
  { name: 'expo-haptics', license: 'MIT', url: 'https://github.com/expo/expo' },
  { name: '@expo-google-fonts/barlow-condensed', license: 'OFL-1.1', url: 'https://github.com/expo/google-fonts' },
  { name: '@expo-google-fonts/inter', license: 'OFL-1.1', url: 'https://github.com/expo/google-fonts' },
];

const MIT_TEXT = `MIT License

Copyright (c) ${new Date().getFullYear()} The app's author

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`;

export default function LicensesScreen() {
  const { palette } = useSettings();
  const router = useRouter();
  const [showMit, setShowMit] = useState(false);
  const s = makeStyles(palette);

  return (
    <SafeAreaView style={[s.container, { backgroundColor: palette.background }]}>
      <ScrollView contentContainerStyle={s.scroll}>
        {/* Header */}
        <View style={s.header}>
          <Pressable onPress={() => router.back()} style={s.backBtn}>
            <MaterialDesignIcons name="arrow-left" size={22} color={palette.text} />
          </Pressable>
          <Text style={s.title}>Open-source Licences</Text>
        </View>

        {/* Intro card */}
        <View style={s.card}>
          <Text style={[s.body, { color: palette.text }]}>
            This app is original code, released under the MIT Licence. It contains no code or sounds from other metronome apps.
          </Text>
          <Text style={[s.body, { color: palette.textSecondary, marginTop: 8 }]}>
            All click sounds and tones are synthesized in real time.
          </Text>
        </View>

        {/* MIT licence */}
        <Pressable style={s.accordion} onPress={() => setShowMit(!showMit)}>
          <Text style={[s.accordionTitle, { color: palette.text }]}>MIT Licence</Text>
          <MaterialDesignIcons name={showMit ? 'chevron-up' : 'chevron-down'} size={20} color={palette.textSecondary} />
        </Pressable>
        {showMit && (
          <View style={[s.card, { marginTop: 0 }]}>
            <Text style={[s.mono, { color: palette.textSecondary }]}>{MIT_TEXT}</Text>
          </View>
        )}

        {/* Third-party */}
        <Text style={s.sectionTitle}>THIRD-PARTY LIBRARIES</Text>
        {THIRD_PARTY.map((lib) => (
          <Pressable
            key={lib.name}
            style={s.libRow}
            onPress={() => Linking.openURL(lib.url).catch(() => {})}
          >
            <View style={{ flex: 1 }}>
              <Text style={{ color: palette.text, fontSize: 14, fontFamily: FontFamilies.bodyRegular }}>{lib.name}</Text>
              <Text style={{ color: palette.textSecondary, fontSize: 12, fontFamily: FontFamilies.bodyRegular }}>{lib.license}</Text>
            </View>
            <MaterialDesignIcons name="open-in-new" size={16} color={palette.textSecondary} />
          </Pressable>
        ))}

        {/* Note card */}
        <View style={[s.card, { marginTop: Spacing.sm }]}>
          <Text style={[s.body, { color: palette.textSecondary }]}>
            Music theory (scales, chord shapes, tunings) is public knowledge and not copyrightable.
          </Text>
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
      flexDirection: 'row', alignItems: 'center', gap: 8,
      paddingTop: Spacing.xs, paddingBottom: Spacing.sm,
    },
    backBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
    title: { color: p.text, fontSize: 20, fontFamily: FontFamilies.bodySemiBold },
    card: {
      backgroundColor: p.surface, borderRadius: Radii.lg, padding: Spacing.sm,
      borderWidth: 1, borderColor: p.hairline, marginBottom: Spacing.sm,
    },
    body: { fontSize: 14, fontFamily: FontFamilies.bodyRegular, lineHeight: 20 },
    mono: { fontSize: 11, fontFamily: 'monospace', lineHeight: 16 },
    accordion: {
      flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
      paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: p.hairline,
    },
    accordionTitle: { fontSize: 15, fontFamily: FontFamilies.bodySemiBold },
    sectionTitle: {
      color: p.textSecondary, fontSize: 12, fontFamily: FontFamilies.bodyMedium,
      letterSpacing: 0.6, textTransform: 'uppercase',
      marginTop: Spacing.md, marginBottom: Spacing.xxs,
    },
    libRow: {
      flexDirection: 'row', alignItems: 'center', paddingVertical: 10,
      borderBottomWidth: 1, borderBottomColor: p.hairline,
    },
  });
}
