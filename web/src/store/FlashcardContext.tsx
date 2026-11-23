import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  DEFAULT_SETTINGS,
  PersistedPayload,
  Rating,
  StudySettings,
} from '../domain/models';
import { INITIAL_CARDS, INITIAL_DECKS } from '../domain/seedData';
import { scheduleCard } from '../domain/sm2';

const STORAGE_KEY = 'kotonoha.web.v1';

interface FlashcardContextValue extends PersistedPayload {
  rateCard: (cardId: string, rating: Rating) => void;
  updateSettings: (patch: Partial<StudySettings>) => void;
  resetFactoryData: () => void;
}

const FlashcardContext = createContext<FlashcardContextValue | null>(null);

function loadInitialState(): PersistedPayload {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedPayload>;
      if (Array.isArray(parsed.decks) && Array.isArray(parsed.cards)) {
        return {
          decks: parsed.decks,
          cards: parsed.cards,
          pinnedDeckIds: parsed.pinnedDeckIds ?? ['deck-genki-ch1'],
          reviewLogs: parsed.reviewLogs ?? [],
          settings: { ...DEFAULT_SETTINGS, ...parsed.settings },
        };
      }
    }
  } catch {
    // Fall back to factory seed data if localStorage is unavailable or corrupt.
  }
  return {
    decks: INITIAL_DECKS,
    cards: INITIAL_CARDS,
    pinnedDeckIds: ['deck-genki-ch1'],
    reviewLogs: [],
    settings: DEFAULT_SETTINGS,
  };
}

export function FlashcardProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedPayload>(loadInitialState);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors in outline mode.
    }
  }, [state]);

  const rateCard = (cardId: string, rating: Rating) => {
    const now = Date.now();
    const dateKey = new Date(now).toISOString().slice(0, 10);
    setState((prev) => {
      const target = prev.cards.find((c) => c.id === cardId);
      if (!target) return prev;
      const nextSrs = scheduleCard(target, rating, now, prev.settings);
      return {
        ...prev,
        cards: prev.cards.map((c) => (c.id === cardId ? { ...c, ...nextSrs } : c)),
        reviewLogs: [
          {
            id: `log-${now}`,
            cardId,
            deckId: target.deckId,
            rating,
            reviewedAt: now,
            dateKey,
            wasNew: target.status === 'new',
          },
          ...prev.reviewLogs,
        ],
      };
    });
  };

  const updateSettings = (patch: Partial<StudySettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  };

  const resetFactoryData = () => {
    setState({
      decks: INITIAL_DECKS,
      cards: INITIAL_CARDS,
      pinnedDeckIds: ['deck-genki-ch1'],
      reviewLogs: [],
      settings: DEFAULT_SETTINGS,
    });
  };

  return (
    <FlashcardContext.Provider value={{ ...state, rateCard, updateSettings, resetFactoryData }}>
      {children}
    </FlashcardContext.Provider>
  );
}

export function useFlashcards(): FlashcardContextValue {
  const ctx = useContext(FlashcardContext);
  if (!ctx) throw new Error('useFlashcards must be used inside FlashcardProvider');
  return ctx;
}
