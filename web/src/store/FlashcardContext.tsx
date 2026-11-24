import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  DEFAULT_SETTINGS,
  GroupCategory,
  GroupProgressionMode,
  JlptBadge,
  PersistedPayload,
  SrsStage,
  StudyGroup,
  StudySettings,
  VocabItem,
} from '../domain/models';
import { INITIAL_GROUPS, INITIAL_ITEMS } from '../domain/seedData';
import {
  applyReviewResult,
  graduateLesson,
  unlockEligibleUnits,
} from '../domain/wanikaniSrs';
import {
  isSupabaseConfigured,
  joinSharedGroupByCode,
  pushUserSrsProgress,
  supabase,
  SyncStatus,
} from '../lib/supabase';

const STORAGE_KEY = 'kotonoha.groups.v3';

interface CreateGroupInput {
  name: string;
  jpSubtitle: string;
  description: string;
  category: GroupCategory;
  jlptBadge?: JlptBadge;
  progressionMode: GroupProgressionMode;
  shareCode?: string;
}

interface FlashcardContextValue extends PersistedPayload {
  syncStatus: SyncStatus;
  completeLessonBatch: (itemIds: string[]) => void;
  submitItemReview: (
    itemId: string,
    totalIncorrect: number
  ) => { previousStage: SrsStage; nextStage: SrsStage } | null;
  createGroup: (input: CreateGroupInput) => StudyGroup;
  toggleGroupInGlobalQueue: (groupId: string) => void;
  addItemsToGroup: (groupId: string, newItems: VocabItem[]) => void;
  joinGroupByCode: (shareCode: string) => Promise<{ ok: boolean; message: string }>;
  syncWithSupabase: () => Promise<void>;
  updateSettings: (patch: Partial<StudySettings>) => void;
  resetFactoryData: () => void;
}

const FlashcardContext = createContext<FlashcardContextValue | null>(null);

function loadInitialState(): PersistedPayload {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedPayload>;
      if (Array.isArray(parsed.groups) && Array.isArray(parsed.items)) {
        const settings = { ...DEFAULT_SETTINGS, ...parsed.settings };
        return {
          groups: parsed.groups,
          items: unlockEligibleUnits(parsed.items, parsed.groups, settings.guruUnlockThreshold),
          totalReviewsCompleted: parsed.totalReviewsCompleted ?? 0,
          settings,
        };
      }
    }
  } catch {
    // Fall back to factory seed groups
  }
  return {
    groups: INITIAL_GROUPS,
    items: unlockEligibleUnits(INITIAL_ITEMS, INITIAL_GROUPS, DEFAULT_SETTINGS.guruUnlockThreshold),
    totalReviewsCompleted: 0,
    settings: DEFAULT_SETTINGS,
  };
}

export function FlashcardProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedPayload>(loadInitialState);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>({
    mode: isSupabaseConfigured ? 'connected' : 'local-only',
    message: isSupabaseConfigured
      ? 'Supabase client configured'
      : 'Offline-first local mode (set VITE_SUPABASE_URL to enable cloud sync)',
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const completeLessonBatch = (itemIds: string[]) => {
    const idSet = new Set(itemIds);
    const now = Date.now();
    setState((prev) => ({
      ...prev,
      items: prev.items.map((item) => (idSet.has(item.id) ? graduateLesson(item, now) : item)),
    }));
  };

  const submitItemReview = (itemId: string, totalIncorrect: number) => {
    let transition: { previousStage: SrsStage; nextStage: SrsStage } | null = null;
    const now = Date.now();

    setState((prev) => {
      const target = prev.items.find((i) => i.id === itemId);
      if (!target) return prev;
      const result = applyReviewResult(target, totalIncorrect, now);
      transition = { previousStage: result.previousStage, nextStage: result.nextStage };

      const updatedItems = prev.items.map((i) => (i.id === itemId ? result.nextItem : i));
      return {
        ...prev,
        items: unlockEligibleUnits(updatedItems, prev.groups, prev.settings.guruUnlockThreshold),
        totalReviewsCompleted: prev.totalReviewsCompleted + 1,
      };
    });

    return transition;
  };

  const createGroup = (input: CreateGroupInput): StudyGroup => {
    const group: StudyGroup = {
      id: `group-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: input.name.trim(),
      jpSubtitle: input.jpSubtitle.trim(),
      description: input.description.trim(),
      category: input.category,
      jlptBadge: input.jlptBadge,
      progressionMode: input.progressionMode,
      includeInGlobalQueue: true,
      shareCode: input.shareCode?.trim().toUpperCase() || undefined,
      createdAt: Date.now(),
    };
    setState((prev) => ({
      ...prev,
      groups: [group, ...prev.groups],
    }));
    return group;
  };

  const toggleGroupInGlobalQueue = (groupId: string) => {
    setState((prev) => ({
      ...prev,
      groups: prev.groups.map((g) =>
        g.id === groupId ? { ...g, includeInGlobalQueue: !g.includeInGlobalQueue } : g
      ),
    }));
  };

  const addItemsToGroup = (groupId: string, newItems: VocabItem[]) => {
    const normalized = newItems.map((i) => ({ ...i, groupId }));
    setState((prev) => ({
      ...prev,
      items: unlockEligibleUnits(
        [...prev.items, ...normalized],
        prev.groups,
        prev.settings.guruUnlockThreshold
      ),
    }));
  };

  const joinGroupByCode = async (shareCode: string) => {
    const trimmed = shareCode.trim().toUpperCase();
    if (!trimmed) return { ok: false, message: 'Enter a class or deck share code.' };
    if (!supabase) {
      const localMatch = state.groups.find((g) => g.shareCode?.toUpperCase() === trimmed);
      return localMatch
        ? { ok: true, message: `Already subscribed locally to "${localMatch.name}".` }
        : { ok: false, message: 'Connect Supabase (VITE_SUPABASE_URL) to fetch remote shared class groups.' };
    }
    try {
      await joinSharedGroupByCode(trimmed);
      return { ok: true, message: `Joined shared group ${trimmed}! Syncing items...` };
    } catch (err) {
      return { ok: false, message: err instanceof Error ? err.message : 'Could not join group.' };
    }
  };

  const syncWithSupabase = async () => {
    if (!supabase) return;
    setSyncStatus((s) => ({ ...s, mode: 'syncing', message: 'Syncing SRS progress...' }));
    try {
      const { data } = await supabase.auth.getUser();
      if (!data.user) {
        setSyncStatus({
          mode: 'connected',
          message: 'Sign in via Supabase Auth in Settings to sync across devices.',
        });
        return;
      }
      await pushUserSrsProgress(data.user.id, state.items);
      setSyncStatus({
        mode: 'connected',
        userEmail: data.user.email,
        lastSyncedAt: Date.now(),
        message: 'All SRS stages synced to Supabase.',
      });
    } catch (err) {
      setSyncStatus({
        mode: 'error',
        message: err instanceof Error ? err.message : 'Sync failed.',
      });
    }
  };

  const updateSettings = (patch: Partial<StudySettings>) => {
    setState((prev) => {
      const nextSettings = { ...prev.settings, ...patch };
      return {
        ...prev,
        settings: nextSettings,
        items: unlockEligibleUnits(prev.items, prev.groups, nextSettings.guruUnlockThreshold),
      };
    });
  };

  const resetFactoryData = () => {
    setState({
      groups: INITIAL_GROUPS,
      items: unlockEligibleUnits(INITIAL_ITEMS, INITIAL_GROUPS, DEFAULT_SETTINGS.guruUnlockThreshold),
      totalReviewsCompleted: 0,
      settings: DEFAULT_SETTINGS,
    });
  };

  return (
    <FlashcardContext.Provider
      value={{
        ...state,
        syncStatus,
        completeLessonBatch,
        submitItemReview,
        createGroup,
        toggleGroupInGlobalQueue,
        addItemsToGroup,
        joinGroupByCode,
        syncWithSupabase,
        updateSettings,
        resetFactoryData,
      }}
    >
      {children}
    </FlashcardContext.Provider>
  );
}

export function useFlashcards(): FlashcardContextValue {
  const ctx = useContext(FlashcardContext);
  if (!ctx) throw new Error('useFlashcards must be used inside FlashcardProvider');
  return ctx;
}
