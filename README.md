# Kotonoha (言の葉) — Multi-Group Japanese Vocabulary SRS

Native **iOS**, **Android**, and **Web** Japanese vocabulary spaced repetition combining **WaniKani-style 9-stage SRS mechanics**, **Bunpro-style independent Study Groups (Buckets)**, **Class Handout / Anki importing**, and **Supabase cloud sync**.

## Key Features

1. **Multi-Bucket Study Groups (No Single Monolithic Level Track)**:
   - Create and study separate SRS buckets — such as **University Japanese Class lists** (pre-seeded with all 39 words from **JAPN 3001: Lesson 6 — C. Koike**), **JLPT N5–N1 Vocabulary tracks**, or **Anki imports**.
   - **Per-Group or Combined Queues**: Launch Lessons & Reviews for a single class bucket before a quiz, or study all active groups together from the Dashboard.
   - **Flexible Progression per Group**: Choose **Open Bucket** (all items immediately unlocked in Lessons) or **Leveled 90% Guru Gate** (unlocks Unit `N+1` inside *that group* when 90% of Unit `N` hits Guru I+).
2. **Supabase Cloud Sync & Shareable Class Groups (`supabase/`)**:
   - Offline-first local storage backed by Postgres + Row-Level Security (`supabase/migrations/001_kotonoha_groups_and_srs.sql`).
   - Classmates can join a shared class bucket via Share Code (e.g. `#JAPN3001-L6`), sharing `vocab_items` while keeping strictly private `user_item_srs` schedules across Web, iOS, and Android.
3. **WaniKani-Style Typed Recall**:
   - 9-stage fixed intervals (`Lesson` → `Apprentice I–IV` → `Guru I–II` → `Master` → `Enlightened` → `Burned`), separate **Lessons** (batches of 5) and **Reviews**, and built-in live **Romaji → Hiragana IME**.
4. **Class Handout / PDF Table & Anki (`.apkg` / `.tsv`) Importers**:
   - Paste numbered/tabular class worksheets (`# 漢字 読み方 英語の意味`) or import Anki `.apkg` SQLite packages & `.tsv` exports directly into any Study Group.

## Repository Layout

| Directory | Target | Stack |
| --- | --- | --- |
| [`supabase/`](./supabase) | Cloud Sync & Auth Schema | Postgres Migrations, RLS Policies, Class Share-Code RPC |
| [`ios/`](./ios) | Native iOS App | Swift, SwiftUI, `@Observable`, `SQLite3`, `URLSession` PostgREST |
| [`android/`](./android) | Native Android App | Kotlin 2.1, Jetpack Compose, Material 3, `SQLiteDatabase` |
| [`web/`](./web) | React Website | React 19, TypeScript, Vite, `@supabase/supabase-js` |
