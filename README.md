# Kotonoha (言の葉) — Japanese SRS Flashcards

On-device Japanese spaced repetition flashcards built natively for **iOS**, **Android**, and the **Web**, unified by the **Hoshizora (星空)** celestial design language and an **Anki-style SM-2** scheduling engine.

## Repository Layout

| Directory | Target | Stack |
| --- | --- | --- |
| [`ios/`](./ios) | Native iOS App | Swift 5.9+, SwiftUI, Observation (`@Observable`), iOS 17+ |
| [`android/`](./android) | Native Android App | Kotlin 2.1, Jetpack Compose, Material 3, StateFlow, Min SDK 26 |
| [`web/`](./web) | React Website | React 19, TypeScript, Vite, HTML5 `<canvas>` & semantic `<ruby>` |

All Expo and React Native dependencies have been removed.

## Hoshizora Design Tokens

- **Celestial Canvas**: `#0B0C1A` with deterministic `#F5E9C9` starfield backdrop
- **Glass Surfaces**: `#12132A` (cards) and `#161836` (elevated controls) with subtle `7%` white borders
- **Semantic Rating Palette**:
  - **Again**: `#FF3B30`
  - **Hard**: `#FF9F0A`
  - **Good / Accent**: `#7C9EF8` (Periwinkle)
  - **Easy**: `#34C759`

## Getting Started

### iOS (`ios/`)

Open `ios/Kotonoha.xcodeproj` in Xcode 16+ and run the **Kotonoha** scheme on any iOS 17+ Simulator or device:

```bash
open ios/Kotonoha.xcodeproj
```

### Android (`android/`)

Open the `android/` folder in Android Studio (Ladybug or newer), let Gradle sync, and run the `app` configuration on an Android emulator or device.

### Website (`web/`)

```bash
cd web
npm install
npm run dev
```
