import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { useSettings } from '@/context/SettingsContext';
import { FontFamilies, Spacing, Radii } from '@/constants/theme';

export default function NotFound() {
  const router = useRouter();
  const { palette } = useSettings();
  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      <Text style={[styles.title, { color: palette.text }]}>Page Not Found</Text>
      <Pressable
        style={[styles.button, { backgroundColor: palette.gold }]}
        onPress={() => router.replace('/')}
      >
        <Text style={[styles.buttonText, { color: palette.goldOnGold }]}>Go Home</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 20, fontFamily: FontFamilies.bodySemiBold, marginBottom: Spacing.md },
  button: { paddingVertical: 12, paddingHorizontal: 24, borderRadius: Radii.md },
  buttonText: { fontSize: 16, fontFamily: FontFamilies.bodySemiBold },
});
