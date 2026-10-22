import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { Flashcard, Rating, scheduleCard, isCardDue, cardForTrack, pickSrs } from './sm2';
import { Deck, INITIAL_DECKS, INITIAL_CARDS } from './seedData';

const STORAGE_KEY = '@kotonoha_on_device_v1';

export type { ReviewLog, PersistedPayload } from './backup';
export type { StudySettings } from './studySettings';
import { ReviewLog, PersistedPayload, parseBackup, serializeBackup } from './backup';
import { StudySettings, StudyStyle, DEFAULT_SETTINGS, validateSettings } from './studySettings';
import { localDateKey } from './studyQueue';
const RECOVERY_KEY = '@kotonoha_before_restore';

interface FlashcardStoreState extends PersistedPayload {
  isHydrated: boolean;
  storageError: string | null;
  hydrationError: string | null;
  getRecoveryBackup: () => Promise<string | null>;
  hydrate: () => Promise<void>;
  // Deck Actions
  addDeck: (deck: Omit<Deck, 'id' | 'createdAt'>) => Promise<string>;
  updateDeck: (deckId: string, updates: Partial<Pick<Deck, 'name' | 'jpSubtitle' | 'description' | 'category'>>) => Promise<void>;
  deleteDeck: (deckId: string) => Promise<void>;
  togglePinDeck: (deckId: string) => Promise<void>;
  resetDeckProgress: (deckId: string) => Promise<void>;
  // Card Actions
  addCard: (
    card: Omit<
      Flashcard,
      'id' | 'status' | 'interval' | 'repetition' | 'easeFactor' | 'dueDate' | 'lapses' | 'createdAt'
    >
  ) => Promise<string>;
  bulkImportCards: (
    deckId: string,
    rawCards: Array<{
      kanji: string;
      furigana: string;
      romaji?: string;
      meaning: string;
      partOfSpeech?: string;
      pitchAccent?: string;
      exampleJa?: string;
      exampleReading?: string;
      exampleEn?: string;
    }>
  ) => Promise<number>;
  updateCard: (
    cardId: string,
    updates: Partial<
      Pick<
        Flashcard,
        | 'kanji'
        | 'furigana'
        | 'romaji'
        | 'meaning'
        | 'partOfSpeech'
        | 'pitchAccent'
        | 'exampleJa'
        | 'exampleReading'
        | 'exampleEn'
      >
    >
  ) => Promise<void>;
  deleteCard: (cardId: string) => Promise<void>;
  resetCardProgress: (cardId: string) => Promise<void>;
  // Spaced Repetition Review Action
  rateCard: (cardId: string, rating: Rating, settings?: StudySettings, studyStyle?: StudyStyle) => Promise<Flashcard>;
  // Settings & Backup Actions
  updateSettings: (updates: Partial<StudySettings>) => Promise<void>;
  exportAllDataJson: () => string;
  importAllDataJson: (jsonString: string) => Promise<{ success: boolean; message: string }>;
  resetToFactoryDecks: () => Promise<void>;
}

export const getLocalDateKey = localDateKey;

export function calculateStreak(reviewLogs: ReviewLog[]): number {
  if (!reviewLogs || reviewLogs.length === 0) return 0;
  const uniqueDates = new Set(reviewLogs.map((r) => r.dateKey));
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let streak = 0;
  let cursor = new Date(today);
  const todayKey = getLocalDateKey(cursor.getTime());

  // If not reviewed yet today, check if yesterday was reviewed
  if (!uniqueDates.has(todayKey)) {
    cursor.setDate(cursor.getDate() - 1);
    if (!uniqueDates.has(getLocalDateKey(cursor.getTime()))) {
      return 0;
    }
  }

  while (uniqueDates.has(getLocalDateKey(cursor.getTime()))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function payload(state: PersistedPayload): PersistedPayload {
  return { decks: state.decks, cards: state.cards, pinnedDeckIds: state.pinnedDeckIds,
    reviewLogs: state.reviewLogs, settings: state.settings };
}

// Serialize durable mutations; publish a new state only after its write succeeds.
let writeQueue: Promise<unknown> = Promise.resolve();
export const useFlashcardStore = create<FlashcardStoreState>((set, get) => {
  const transaction = <T,>(change: (state: FlashcardStoreState) => { patch: Partial<PersistedPayload>; result: T }, backup = false): Promise<T> => {
    const operation = writeQueue.then(async () => {
      const state = get();
      const { patch, result } = change(state);
      const next = { ...payload(state), ...patch };
      if (backup) await AsyncStorage.setItem(RECOVERY_KEY, serializeBackup(payload(state)));
      await AsyncStorage.setItem(STORAGE_KEY, serializeBackup(next));
      set({ ...patch, storageError: null });
      return result;
    }).catch((error) => {
      set({ storageError: error instanceof Error ? error.message : 'Could not save changes. Please try again.' });
      throw error;
    });
    writeQueue = operation.catch(() => {});
    return operation;
  };
  return {
  decks: INITIAL_DECKS,
  cards: INITIAL_CARDS,
  pinnedDeckIds: ['deck-genki-ch1'],
  reviewLogs: [],
  settings: DEFAULT_SETTINGS,
  isHydrated: false,
  storageError: null,
  hydrationError: null,
  getRecoveryBackup: () => AsyncStorage.getItem(RECOVERY_KEY),
  hydrate: async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      const restored = raw ? parseBackup(raw) : payload(get());
      set({ ...restored, isHydrated: true, hydrationError: null });
    } catch (error) {
      set({ hydrationError: error instanceof Error ? error.message : 'Could not load saved cards.' });
    }
  },

  addDeck: async (input) => transaction((state) => {
    const id = makeId('deck');
    const deck: Deck = { ...input, id, name: input.name.trim(), jpSubtitle: input.jpSubtitle.trim(),
      description: input.description.trim(), category: input.category.trim() || 'Custom', createdAt: Date.now() };
    if (!deck.name) throw new Error('Deck name is required.');
    return { patch: { decks: [deck, ...state.decks] }, result: id };
  }),
  updateDeck: async (id, updates) => transaction((state) => ({
    patch: { decks: state.decks.map((deck) => deck.id === id ? { ...deck, ...updates } : deck) }, result: undefined,
  })),
  deleteDeck: async (id) => transaction((state) => ({
    patch: { decks: state.decks.filter((deck) => deck.id !== id), cards: state.cards.filter((card) => card.deckId !== id),
      pinnedDeckIds: state.pinnedDeckIds.filter((pin) => pin !== id) }, result: undefined,
  })),
  togglePinDeck: async (id) => transaction((state) => ({
    patch: { pinnedDeckIds: state.pinnedDeckIds.includes(id) ? state.pinnedDeckIds.filter((pin) => pin !== id) : [...state.pinnedDeckIds, id] }, result: undefined,
  })),
  resetDeckProgress: async (id) => transaction((state) => ({
    patch: { cards: state.cards.map((card) => card.deckId === id ? resetCard(card, state.settings.startingEase) : card) }, result: undefined,
  })),
  addCard: async (input) => transaction((state) => {
    if (!state.decks.some((deck) => deck.id === input.deckId)) throw new Error('Create or select a deck first.');
    if (!input.kanji.trim() || !input.meaning.trim()) throw new Error('Japanese word and meaning are required.');
    const card = makeCard(input, state.settings.startingEase);
    return { patch: { cards: [card, ...state.cards] }, result: card.id };
  }),
  bulkImportCards: async (deckId, inputs) => transaction((state) => {
    if (!state.decks.some((deck) => deck.id === deckId)) throw new Error('Create or select a deck first.');
    const cards = inputs.filter((input) => input.kanji.trim() && input.meaning.trim()).map((input) =>
      makeCard({ ...input, deckId, partOfSpeech: input.partOfSpeech || 'Vocab' }, state.settings.startingEase));
    return { patch: { cards: [...cards, ...state.cards] }, result: cards.length };
  }),
  updateCard: async (id, updates) => transaction((state) => ({
    patch: { cards: state.cards.map((card) => card.id === id ? { ...card, ...updates } : card) }, result: undefined,
  })),
  deleteCard: async (id) => transaction((state) => ({
    patch: { cards: state.cards.filter((card) => card.id !== id) }, result: undefined,
  })),
  resetCardProgress: async (id) => transaction((state) => ({
    patch: { cards: state.cards.map((card) => card.id === id ? resetCard(card, state.settings.startingEase) : card) }, result: undefined,
  })),
  rateCard: async (id, rating, sessionSettings, studyStyle) => transaction((state) => {
    const now = Date.now();
    const card = state.cards.find((card) => card.id === id);
    if (!card) throw new Error('This card is no longer available.');
    const style = studyStyle ?? 'flashcards';
    // Reading quizzes keep their own schedule in `readingSrs`; flashcards use the card's main fields.
    const view = cardForTrack(card, style);
    const next = { ...view, ...scheduleCard(view, rating, now, sessionSettings ?? state.settings),
      introducedOn: view.introducedOn ?? (view.status === 'new' ? localDateKey(now) : undefined) };
    const saved = style === 'reading' ? { ...card, readingSrs: pickSrs(next) } : { ...next, readingSrs: card.readingSrs };
    const log: ReviewLog = { id: makeId('log'), cardId: id, deckId: card.deckId, rating,
      reviewedAt: now, dateKey: localDateKey(now), wasNew: view.status === 'new', studyStyle: style };
    return { patch: { cards: state.cards.map((c) => c.id === id ? saved : c), reviewLogs: [log, ...state.reviewLogs] }, result: next };
  }),
  updateSettings: async (updates) => transaction((state) => ({
    patch: { settings: validateSettings({ ...state.settings, ...updates }) }, result: undefined,
  })),
  exportAllDataJson: () => serializeBackup(payload(get())),
  importAllDataJson: async (json) => {
    try {
      const restored = parseBackup(json);
      await transaction(() => ({ patch: restored, result: undefined }), true);
      return { success: true, message: `Restored ${restored.decks.length} decks and ${restored.cards.length} cards.` };
    } catch (error) {
      return { success: false, message: error instanceof Error ? error.message : 'Could not restore backup.' };
    }
  },
  resetToFactoryDecks: async () => transaction((state) => ({
    patch: { decks: INITIAL_DECKS, cards: INITIAL_CARDS, pinnedDeckIds: ['deck-genki-ch1'], reviewLogs: [], settings: state.settings }, result: undefined,
  }), true),
};
});

function makeId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function resetCard(card: Flashcard, startingEase: number): Flashcard {
  return { ...card, status: 'new', interval: 0, repetition: 0, easeFactor: startingEase,
    dueDate: Date.now(), lapses: 0, lastReviewedAt: undefined, learningStep: undefined, readingSrs: undefined };
}

function makeCard(input: Pick<Flashcard, 'deckId' | 'kanji' | 'furigana' | 'meaning' | 'partOfSpeech'> & Partial<Flashcard>, ease: number): Flashcard {
  return { ...input, id: makeId('card'), kanji: input.kanji.trim(), furigana: input.furigana.trim(),
    meaning: input.meaning.trim(), status: 'new', interval: 0, repetition: 0, easeFactor: ease,
    dueDate: Date.now(), lapses: 0, createdAt: Date.now() };
}

/**
 * Helper to compute deck-specific due/new/learning/review/mastered counts
 */
export function getDeckCounts(cards: Flashcard[], deckId?: string, now: number = Date.now()) {
  const filtered = deckId && deckId !== 'all' ? cards.filter((c) => c.deckId === deckId) : cards;
  let newCount = 0;
  let learningDueCount = 0;
  let reviewDueCount = 0;
  let masteredCount = 0;

  filtered.forEach((c) => {
    if (c.status === 'new') {
      newCount += 1;
    } else if (c.status === 'learning' || c.status === 'relearning') {
      if (isCardDue(c, now)) learningDueCount += 1;
    } else if (c.status === 'review') {
      if (isCardDue(c, now)) reviewDueCount += 1;
      if (c.interval >= 7) masteredCount += 1;
    }
  });

  const totalDue = newCount + learningDueCount + reviewDueCount;
  return {
    totalCards: filtered.length,
    newCount,
    learningDueCount,
    reviewDueCount,
    totalDue,
    masteredCount,
  };
}
