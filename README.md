# Kotonoha (言の葉) — WaniKani-Style Japanese Vocabulary SRS

On-device Japanese vocabulary spaced repetition built natively for **iOS**, **Android**, and the **Web**, combining **WaniKani-style leveled SRS mechanics** with **Anki `.apkg` / `.tsv` deck importing** under the **Hoshizora (星空)** celestial design language.

## Core Mechanics

1. **9-Stage Fixed SRS Progression (`Lesson → Burned`)**:
   - **Stage 0 (`Lesson`)** → **Apprentice I–IV** (`4h`, `8h`, `23h`, `47h`) → **Guru I–II** (`1w`, `2w`) → **Master** (`1mo`) → **Enlightened** (`4mo`) → **Burned** (retired).
   - Stage drops follow WaniKani’s penalty formula: `max(1, stage - ceil(mistakes / 2) * penaltyFactor)` (`penaltyFactor = 2` for Guru+ items, `1` for Apprentice).
2. **Separate Lessons & Reviews Queues**:
   - Unlocked vocabulary starts in **Lessons** (learned in batches of 5 with readings, meanings, pitch accent, mnemonics, and context sentences) before graduating to **Apprentice I**.
3. **Typed Reading & Meaning Prompts + Built-In Romaji → Kana IME**:
   - Reviews test **Reading** (live Romaji → Hiragana conversion) and **Meaning** (English with typo tolerance & synonyms) independently; items change SRS stage once both halves are answered.
   - Wrong-script answers (e.g., romaji leftovers or typing English into the reading prompt) trigger a non-penalizing shake prompt.
4. **Level Progression (90% Guru Gate)**:
   - Reaching **Guru I+** (`stage >= 5`) on 90% of a level’s vocabulary automatically unlocks the next level into the **Lessons** queue.
5. **Anki Importer (`.apkg` & `.txt` / `.tsv`)**:
   - Parses Anki `.apkg` SQLite collections (`collection.anki21` / `collection.anki2` `notes` + `cards.ivl`) and `.txt`/`.tsv` exports, cleans HTML / `[sound:...]` / `漢字[かんじ]` furigana tags, and lets users choose between **mapping Anki intervals to Apprentice..Burned** or **starting all items in Lessons**.

## Repository Layout

| Directory | Target | Stack |
| --- | --- | --- |
| [`ios/`](./ios) | Native iOS App | Swift, SwiftUI, `@Observable`, Native `SQLite3`, iOS 17+ |
| [`android/`](./android) | Native Android App | Kotlin 2.1, Jetpack Compose, Material 3, Android `SQLiteDatabase`, Min SDK 26 |
| [`web/`](./web) | React Website | React 19, TypeScript, Vite, HTML5 `<canvas>` & `<ruby>` |

## Running Locally

### iOS (`ios/`)
```bash
open ios/Kotonoha.xcodeproj
```

### Android (`android/`)
Open `android/` in Android Studio, sync Gradle, and run `app`.

### Website (`web/`)
```bash
cd web
npm install
npm run dev
```
