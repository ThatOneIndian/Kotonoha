# Kotonoha Supabase Backend

Kotonoha uses **offline-first local persistence + Supabase cloud sync** so learners can:
1. Sync their personal Apprentice → Burned SRS stages across **Web**, **iOS**, and **Android**.
2. Create and share **Study Groups** (e.g., `JAPN3001-L6` for a university Japanese class) where every classmate studies the shared vocabulary list while keeping strictly private `user_item_srs` schedules enforced by Postgres Row-Level Security (RLS).

## Setup

1. Create a Supabase project and run [`migrations/001_kotonoha_groups_and_srs.sql`](./migrations/001_kotonoha_groups_and_srs.sql) in the SQL Editor (or via `supabase db push`).
2. Configure environment keys per client:
   - **Web (`web/.env.local`)**:
     ```env
     VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
     VITE_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_KEY
     ```
   - **iOS (`ios/Kotonoha/Sync/SupabaseSyncService.swift`)**: Set `SUPABASE_URL` and `SUPABASE_ANON_KEY` in Xcode Scheme Environment Variables or `Info.plist`.
   - **Android (`android/local.properties`)**: Set `SUPABASE_URL` and `SUPABASE_ANON_KEY`.
