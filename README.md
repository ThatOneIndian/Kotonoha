# Kotonoha (言の葉) — On-Device Japanese SRS Flashcards

A custom React Native + Expo mobile & web flashcard app for Japanese class with an **Anki-style SM-2 spaced repetition engine**, built 100% on-device using the **Xpenzes (Hoshizora)** design language.

## Design Language (Xpenzes / Hoshizora)

- **Celestial Canvas (`#0b0c1a`) & `Starfield` Backdrop**: 60fps memoized starry sky background (`#f5e9c9` stars) across every screen.
- **Typography**:
  - **Headers & Display**: `CormorantGaramond_600SemiBold`
  - **UI, Metrics & Japanese Cards**: `Outfit_300Light`, `Outfit_400Regular`, `Outfit_500Medium`, `Outfit_600SemiBold`
- **Glassmorphic Cards (`#12132a` / `#161836`)**: Subtle `rgba(255,255,255,0.07)` borders, periwinkle `#7c9ef8` primary accents, and semantic rating colors (`#FF3B30` Again, `#FF9F0A` Hard, `#7c9ef8` Good, `#34C759` Easy).

## Key Features

- **100% On-Device Persistence**: Powered by Zustand + `@react-native-async-storage/async-storage`. No cloud account or internet connection required.
- **Anki SM-2 Spaced Repetition (`utils/sm2.ts`)**:
  - Tracks `status` (`new`, `learning`, `review`, `relearning`), `interval`, `easeFactor`, `repetition`, `dueDate`, and `lapses`.
  - Live next-interval preview (`<1m`, `6m`, `1d`, `4d`, etc.) above all 4 rating buttons.
  - Supports both **Due Queue** mode and **Cram / Practice All** mode.
- **Japanese-Specific Flashcard Fields**:
  - Kanji / Expression + Furigana (`RubyText` component) + Romaji + English Meaning + Part of Speech + Pitch Accent / Conjugation Notes + Contextual Example Sentences.
  - **Peek Furigana** button on card fronts and **Reverse Recall (EN ➔ JP)** toggle in Settings.
- **Bulk Class List Importer & JSON Backup**:
  - Paste vocabulary lists from class (`Kanji | Furigana | Meaning | Example`) to create cards in bulk.
  - Full JSON export & restore in Settings.

## Running Locally

```bash
npm install
npx expo start -c
```
