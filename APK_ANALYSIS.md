# APK Analysis: com.bobek.metronome

## Identity

| Field | Value |
|---|---|
| **Package name** | `com.bobek.metronome` |
| **App name** | Metronome |
| **Author** | Philipp Bobek (philipp.bobek@mailbox.org) |
| **Source code** | https://github.com/Kr0oked/Metronome |
| **Git revision** | `a67d4b3392361db88d1dc9f3f61edd3fcc56160d` |
| **Build tool** | Android Gradle Plugin 9.5.2 |
| **UI framework** | Jetpack Compose (Material 3 / Material You) |
| **DI** | Hilt/Dagger |
| **Data persistence** | AndroidX DataStore (Preferences) |
| **Architecture** | Native Kotlin — `MainActivity`, `MetronomeService` (foreground service), `MetronomeApplication` |

## License

- **App license**: **GNU GPLv3** (the string `license_gpl_3_0` is present, and the full GPL v3 text is bundled in `res/1m.txt`).
- The APK also bundles LGPL v3 (`res/Sd.txt`), Apache 2.0 (`res/0M.txt`), and BSD 3-Clause (`res/dd.txt`) for third-party dependencies.
- A "Third-party licenses" screen exists (using `de.philipp_bobek.oss_licenses_parser`).

> **Implication for our build**: The reference APK is GPLv3-licensed open-source software. We are building a **new, independent app** from scratch in React Native/Expo. We will study its feature set for inspiration, but we will **not copy, link, or reuse** any of its code, assets (WAV files, images), or strings. Our app will have its own package name, branding, and entirely original implementation.

## Features (extracted from string resources & structure)

### Core Metronome
- **Tempo (BPM)**: adjustable via increment/decrement buttons and **tap tempo** ("Tap multiple times to set the tempo").
- **Tempo markings** displayed: Largo, Larghetto, Adagio, Andante, Moderato, Allegro, Presto, Prestissimo.
- **Beats**: configurable number of beats per measure.
- **Subdivisions**: configurable beat subdivisions.
- **Emphasize first beat**: toggle to accent the downbeat.

### Sounds
Four synthesized sound types (generated, not sampled files despite WAV presence):
1. **Sine wave** (`sine_wave_strong`, `sine_wave_sub`, `sine_wave_weak`)
2. **Square wave**
3. **Pluck** (`pluck_sub` variant exists)
4. **Risset drum**

Each sound has strong/weak/sub variants for accent differentiation.

### Audio Files (WAV)
- 12 WAV files bundled, all mono 48 kHz IEEE Float.
- Two sizes: ~9.7 KB (short click, ~100 samples) and ~19.3 KB (longer, ~200 samples).
- These are likely the pre-rendered sound samples for the four sound types × strong/weak/sub.

### Visual Feedback
- **Tick visualization**: animated beat indicator with configurable size, active/inactive tick colors.
- Beat indicator shows the current beat position.

### Background Playback & Notifications
- Runs as an Android **foreground service** (`MetronomeService`) with a persistent notification.
- Notification channel: "Playback" (`notification_playback_title`).
- Stop action via intent: `com.bobek.metronome.intent.action.STOP`.
- Notification text: "Metronome is playing" / "Current metronome playback".

### UI / Design
- Jetpack Compose with Material 3 (Material You dynamic colors).
- Single-screen app — no multi-screen navigation detected.
- Material Design theming with both light and dark theme support (`md_theme_dark_*`, `md_theme_light_*`).

### Localization
Multi-language support detected: English, German, Spanish, Portuguese, Italian, French, Finnish, Dutch, Turkish, Polish, Czech, and possibly more.

### About / Settings
- **About** screen with version display.
- **License** viewer (GPLv3 + third-party licenses).
- DataStore-based preferences for persisting settings.

## What's NOT Present
- No presets/saved tempos
- No timer/practice-session features
- No polyrhythm or swing
- No guitar-specific features (tuner, chord reference)
- No audio input/tap detection
- No playlist or setlist
- No volume control UI (uses system volume)

## Architecture Summary

```
MainActivity (Compose UI)
  └── MetronomeScreen (single-screen UI)
       ├── Tempo selector (BPM + tap tempo + markings)
       ├── Beats selector
       ├── Subdivisions selector  
       ├── Sound selector (4 types)
       ├── Emphasize first beat toggle
       └── Tick visualization (beat indicator)

MetronomeService (foreground service)
  └── Audio playback engine (WAV samples at 48kHz)

MetronomeApplication (Hilt application class)

DataStore (preferences persistence)
```

## Key Takeaways for Our Build

1. **Simple, focused feature set**: BPM control, beats, subdivisions, sound selection, tap tempo, visual feedback.
2. **Single-screen design**: Everything on one screen — no complex navigation needed.
3. **Audio generation**: Uses pre-rendered WAV samples at 48 kHz for precise timing.
4. **Background playback**: Essential for a metronome — users need it while reading sheet music.
5. **Tempo markings**: Nice UX touch mapping BPM ranges to musical terms.
6. **Our opportunity**: Add guitar-specific features (tuner, practice timer, presets) that this app lacks.
