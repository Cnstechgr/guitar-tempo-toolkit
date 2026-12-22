# Licensing Notes — Guitar Tempo Toolkit

## Reference APK

The reference APK (`com.bobek.metronome`) is **"Metronome"** by Philipp Bobek, licensed under the **GNU General Public License v3.0 (GPLv3)**.
- Source code: https://github.com/Kr0oked/Metronome
- It is a native Android (Kotlin/Jetpack Compose) app.

## Our App — Completely Independent Implementation

**Guitar Tempo Toolkit** is a completely independent implementation built from scratch with React Native and Expo. Specifically:

- **No code copied**: Not a single line of code was taken from the reference app. Our app is written in TypeScript; the reference is in Kotlin.
- **No assets copied**: No icons, images, WAV files, or other binary assets were taken from the reference app.
- **No strings copied**: All text, labels, and UI copy are original.
- **No artwork copied**: The app icon was AI-generated specifically for this project.
- **Different architecture**: React Native + Expo (cross-platform) vs. native Android (Kotlin + Jetpack Compose).
- **Different audio approach**: We synthesize all sounds at runtime using the Web Audio API (OscillatorNode, BiquadFilterNode, GainNode). The reference app uses pre-rendered WAV samples.

## Recommended License: MIT

We recommend releasing this app under the **MIT License** (permissive). This allows anyone to use, modify, and share the code.

- GPLv3 would only be required if we had copied GPL-licensed code, which we did not.
- The MIT License is the standard choice for Expo/React Native projects.

## Third-Party Dependencies

All third-party dependencies are standard Expo and React Native packages, licensed under MIT or Apache-2.0:
- `expo`, `react-native`, `react-native-paper` — MIT
- `react-native-svg` — MIT
- `react-native-audio-api` (Software Mansion) — MIT (native Web Audio engine used for all sound and tuner mic input on Android/iOS)
- `@react-native-async-storage/async-storage` — MIT
- `expo-keep-awake`, `expo-haptics` — MIT
- `@expo-google-fonts/*` — OFL-1.1 (font license)

## Audio

All metronome click sounds, reference tones, and drone sounds are **synthesized at runtime** via Web Audio API oscillators and filters. No sampled audio files are bundled with the app.

## Microphone Permission

The `RECORD_AUDIO` permission (Android) and `NSMicrophoneUsageDescription` (iOS) are used **only** for the chromatic tuner feature. Audio from the microphone is processed entirely on-device using autocorrelation pitch detection. No audio is recorded, stored, or transmitted.

## Naming

Our app is named **"Guitar Tempo Toolkit"**, which is distinct from the reference app's name ("Metronome").

## Sharing

Users can freely share the APK built from this project, subject to the MIT License terms.
