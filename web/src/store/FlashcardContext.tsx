import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  DEFAULT_SETTINGS,
  PersistedPayload,
  SrsStage,
  StudySettings,
  VocabDeck,
  VocabItem,
} from '../domain/models';
import { INITIAL_DECKS, INITIAL_ITEMS } from '../domain/seedData';
import {
  applyReviewResult,
  graduateLesson,
  unlockEligibleLevels,
} from '../domain/wanikaniSrs';

const STORAGE_KEY = 'kotonoha.wk.v2';

interface FlashcardContextValue extends PersistedPayload {
  completeLessonBatch: (itemIds: string[]) => void;
  submitItemReview: (
    itemId: string,
    totalIncorrect: number
  ) => { previousStage: SrsStage; nextStage: SrsStage } | null;
  importAnkiDeck: (deckName: string, importedItems: VocabItem[]) => void;
  updateSettings: (patch: Partial<StudySettings>) => void;
  resetFactoryData: () => void;
}

const FlashcardContext = createContext<FlashcardContextValue | null>(null);

function loadInitialState(): PersistedPayload {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedPayload>;
      if (Array.isArray(parsed.decks) && Array.isArray(parsed.items)) {
        const settings = { ...DEFAULT_SETTINGS, ...parsed.settings };
        return {
          decks: parsed.decks,
          items: unlockEligibleLevels(parsed.items, settings.guruUnlockThreshold),
          totalReviewsCompleted: parsed.totalReviewsCompleted ?? 0,
          settings,
        };
      }
    }
  } catch {
    // Fall back to factory seed data
  }
  return {
    decks: INITIAL_DECKS,
    items: unlockEligibleLevels(INITIAL_ITEMS, DEFAULT_SETTINGS.guruUnlockThreshold),
    totalReviewsCompleted: 0,
    settings: DEFAULT_SETTINGS,
  };
}

export function FlashcardProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedPayload>(loadInitialState);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in outline mode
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
        items: unlockEligibleLevels(updatedItems, prev.settings.guruUnlockThreshold),
        totalReviewsCompleted: prev.totalReviewsCompleted + 1,
      };
    });

    return transition;
  };

  const importAnkiDeck = (deckName: string, importedItems: VocabItem[]) => {
    if (importedItems.length === 0) return;
    const deckId = importedItems[0].deckId;
    const newDeck: VocabDeck = {
      id: deckId,
      name: deckName,
      jpSubtitle: 'Anki インポート語彙',
      description: `Imported ${importedItems.length} vocabulary items from Anki.`,
      source: 'anki',
      createdAt: Date.now(),
    };
    setState((prev) => ({
      ...prev,
      decks: [newDeck, ...prev.decks],
      items: unlockEligibleLevels([...prev.items, ...importedItems], prev.settings.guruUnlockThreshold),
    }));
  };

  const updateSettings = (patch: Partial<StudySettings>) => {
    setState((prev) => {
      const nextSettings = { ...prev.settings, ...patch };
      return {
        ...prev,
        settings: nextSettings,
        items: unlockEligibleLevels(prev.items, nextSettings.guruUnlockThreshold),
      };
    });
  };

  const resetFactoryData = () => {
    setState({
      decks: INITIAL_DECKS,
      items: unlockEligibleLevels(INITIAL_ITEMS, DEFAULT_SETTINGS.guruUnlockThreshold),
      totalReviewsCompleted: 0,
      settings: DEFAULT_SETTINGS,
    });
  };

  return (
    <FlashcardContext.Provider
      value={{
        ...state,
        completeLessonBatch,
        submitItemReview,
        importAnkiDeck,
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
