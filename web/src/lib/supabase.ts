import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { StudyGroup, VocabItem } from '../domain/models';

const DEFAULT_PROJECT_URL = 'https://thsbeadvjfweckvnjxva.supabase.co';
const DEFAULT_PUBLISHABLE_KEY = 'sb_publishable_X9jJdHarPIjMYpHysvsGAA_T1A11P9y';

const supabaseUrl =
  (import.meta.env.VITE_SUPABASE_URL as string | undefined) || DEFAULT_PROJECT_URL;
const supabaseKey =
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined) ||
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ||
  DEFAULT_PUBLISHABLE_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);

export const supabase: SupabaseClient = createClient(supabaseUrl, supabaseKey);

export interface SyncStatus {
  mode: 'local-only' | 'connected' | 'syncing' | 'error';
  lastSyncedAt?: number;
  userEmail?: string | null;
  message?: string;
}

/** Fetches public and subscribed Study Groups + vocabulary from the Kotonoha Supabase database. */
export async function fetchRemoteGroupsAndItems(): Promise<{
  groups: StudyGroup[];
  items: Omit<VocabItem, 'unlocked' | 'srsStage' | 'nextReviewAt' | 'correctStreak' | 'userSynonyms'>[];
}> {
  const [{ data: groupRows, error: gErr }, { data: itemRows, error: iErr }] = await Promise.all([
    supabase.from('study_groups').select('*').order('created_at', { ascending: false }),
    supabase
      .from('vocab_items')
      .select('*')
      .order('unit_number', { ascending: true })
      .order('sort_order', { ascending: true }),
  ]);

  if (gErr) throw gErr;
  if (iErr) throw iErr;

  const groups: StudyGroup[] = (groupRows ?? []).map((row) => ({
    id: row.id as string,
    name: row.title as string,
    jpSubtitle: (row.jp_subtitle as string) ?? '',
    description: (row.description as string) ?? '',
    category: row.category,
    jlptBadge: row.jlpt_badge ?? undefined,
    progressionMode: row.progression_mode,
    includeInGlobalQueue: true,
    shareCode: row.share_code ?? undefined,
    createdAt: Date.parse(row.created_at as string) || Date.now(),
  }));

  const items = (itemRows ?? []).map((row) => ({
    id: row.id as string,
    groupId: row.group_id as string,
    unitNumber: (row.unit_number as number) ?? 1,
    word: row.word as string,
    readings: (row.readings as string[]) ?? [],
    meanings: (row.meanings as string[]) ?? [],
    partOfSpeech: (row.part_of_speech as string) ?? 'Vocabulary',
    pitchAccent: (row.pitch_accent as string) ?? undefined,
    usageNote: (row.usage_note as string) ?? undefined,
    meaningMnemonic: (row.meaning_mnemonic as string) ?? undefined,
    readingMnemonic: (row.reading_mnemonic as string) ?? undefined,
    contextSentences: Array.isArray(row.context_sentences) ? row.context_sentences : [],
    createdAt: Date.parse(row.created_at as string) || Date.now(),
  }));

  return { groups, items };
}

/** Upserts the signed-in learner's private SRS state (`user_item_srs`) to Supabase. */
export async function pushUserSrsProgress(userId: string, items: VocabItem[]): Promise<void> {
  const rows = items.map((item) => ({
    user_id: userId,
    item_id: item.id,
    group_id: item.groupId,
    unlocked: item.unlocked,
    srs_stage: item.srsStage,
    next_review_at: item.nextReviewAt ? new Date(item.nextReviewAt).toISOString() : null,
    correct_streak: item.correctStreak,
    user_synonyms: item.userSynonyms,
    updated_at: new Date().toISOString(),
  }));

  const { error } = await supabase.from('user_item_srs').upsert(rows, {
    onConflict: 'user_id,item_id',
  });
  if (error) throw error;
}

/** Joins a classmate's shared Study Group using its share code (e.g. `JAPN3001-L6`). */
export async function joinSharedGroupByCode(shareCode: string): Promise<string> {
  const { data, error } = await supabase.rpc('join_group_by_share_code', {
    p_share_code: shareCode,
  });
  if (error) throw error;
  return data as string;
}
