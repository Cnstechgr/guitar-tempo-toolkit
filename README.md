# Guitar Tempo Toolkit

A comprehensive guitar-focused metronome and practice app for Android, built with React Native and Expo.

<p align="center">
  <img src="docs/screenshots/metronome.png" width="200" alt="Metronome" />
  <img src="docs/screenshots/tuner.png" width="200" alt="Tuner" />
  <img src="docs/screenshots/scales.png" width="200" alt="Scales and chords" />
</p>

## 📥 Download

Get the latest APK from the [**Releases**](../../releases/latest) page and open it on your Android phone.
Android will ask you to allow "Install unknown apps" for your browser or file manager. If Google Play Protect warns about an unknown app, tap **More details → Install anyway**. To update, install the new APK over the old one; your settings and presets are kept.

## Features

### 🎵 Metronome
- Precise audio engine using Web Audio API with lookahead scheduling
- BPM range: 20–300 with tempo markings (Grave through Prestissimo)
- Tap tempo (averages last 8 taps)
- Direct BPM entry via numeric keypad
- Configurable time signatures: 2/4, 3/4, 4/4, 5/4, 6/8, 7/8, 12/8, and custom (1–12 beats)
- Subdivisions: Quarter, Eighths, Triplets, Sixteenths, Swing
- 4 synthesized click sounds: Click (noise burst), Woodblock (filtered sine), Digital Beep (square wave), Deep Kick (sine sweep)
- Per-beat accent control: accent, normal, or mute
- Volume control, screen flash on downbeat, count-in (0/1/2/4 bars)
- Presets: save, load, rename, reorder, delete
- Sample presets included for first-time users

### 🏋️ Trainer
- **Speed Trainer**: Gradually increase BPM from start to target with configurable increment and bars per step
- **Gap/Mute Trainer**: Alternating play and mute phases to develop internal timing
- **Practice Timer**: Countdown timer with session logging
- **Practice Stats**: Daily minutes, weekly total, streak tracking, 30-day bar chart

### 🎸 Tuner
- Chromatic tuner using microphone input (Web Audio API + autocorrelation pitch detection)
- Semi-circular needle gauge with ±50 cents range
- Color-coded accuracy: green (±5 cents), gold (±15), red (>15)
- 7 tuning presets: Standard, Drop D, DADGAD, Open G, Open D, Eb Standard, D Standard
- Reference tone playback for each string
- Adjustable A4 reference (432–446 Hz)

### 🎼 Scales & Chords
- **Scales**: 12 scale types (Major, Minor, Pentatonic, Blues, Modes) across all 12 roots
- Interactive SVG fretboard diagram (6 strings × 16 frets)
- Position filtering (Open, 3-7, 5-9, 7-11, 10-14, Full)
- Toggle between note names and interval labels
- Left-handed mode
- **Chords**: 25 open chord voicings + barre chords (E-shape and A-shape)
- Detailed chord diagrams with finger numbers, muted/open string indicators

### 🎵 Drone
- Continuous tone generator (C2–C5)
- Sawtooth + sine overtone through lowpass filter
- Independent volume control
- Plays across all tabs

### ⚙️ Settings
- Dark/Light theme
- Left-handed fretboard toggle
- Default BPM, count-in, haptic feedback, screen flash
- A4 reference frequency
- Practice history reset
- Open-source licences screen

## Screenshots

| Metronome | Trainer | Tuner |
|:---:|:---:|:---:|
| <img src="docs/screenshots/metronome.png" width="240" alt="Metronome screen" /> | <img src="docs/screenshots/trainer.png" width="240" alt="Speed trainer screen" /> | <img src="docs/screenshots/tuner.png" width="240" alt="Chromatic tuner screen" /> |
| **Scales & Chords** | **Presets** | **Settings** |
| <img src="docs/screenshots/scales.png" width="240" alt="Scale fretboard screen" /> | <img src="docs/screenshots/presets.png" width="240" alt="Presets screen" /> | <img src="docs/screenshots/settings.png" width="240" alt="Settings screen" /> |

## Tech Stack

- **Framework**: React Native + Expo (SDK 58)
- **Language**: TypeScript
- **UI**: react-native-paper (Material Design 3)
- **Audio**: Web Audio API — the browser implementation on web, [react-native-audio-api](https://github.com/software-mansion/react-native-audio-api) (MIT) on Android/iOS
- **Graphics**: react-native-svg for fretboard and tuner gauge
- **Persistence**: AsyncStorage
- **Fonts**: Barlow Condensed (display), Inter (body)

## Running Locally

```bash
cd react_native_space

# Install dependencies
yarn install

# Start development server
npx expo start

# Run on web
npx expo start --web

```

The sound engine and tuner use a native module, so on a phone they need a native build (not Expo Go).

## Building

To build an APK yourself (requires the Android SDK and JDK 17+):

```bash
cd react_native_space
yarn install
npx expo prebuild --platform android
cd android && ./gradlew assembleRelease
# APK: android/app/build/outputs/apk/release/app-release.apk
```

`app.json` contains build-platform identifiers (package name, scheme); change `android.package` to your own before publishing your own builds.

## License

MIT — see [LICENSE](./LICENSE)

## Credits

This app is an independent implementation inspired by common metronome app patterns. No code, assets, or strings were copied from any existing app. All sounds are synthesized at runtime. The app icon was AI-generated for this project.
