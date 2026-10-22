import type { Deck } from './seedData';
import { Flashcard, Rating, pickSrs } from './sm2';
import { StudySettings, validateSettings } from './studySettings';

export interface ReviewLog {
  id: string;
  cardId: string;
  deckId: string;
  rating: Rating;
  reviewedAt: number;
  dateKey: string;
  wasNew?: boolean;
  studyStyle?: 'flashcards' | 'reading';
}

export interface PersistedPayload {
  decks: Deck[];
  cards: Flashcard[];
  pinnedDeckIds: string[];
  reviewLogs: ReviewLog[];
  settings: StudySettings;
}

export const BACKUP_VERSION = 2;
export const MAX_BACKUP_BYTES = 20 * 1024 * 1024;

function object(value: unknown, label: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(`${label} must be an object.`);
  return value as Record<string, unknown>;
}

function string(value: unknown, label: string, required = false): asserts value is string {
  if (typeof value !== 'string' || (required && !value.trim())) throw new Error(`${label} must be ${required ? 'a nonempty' : 'a'} string.`);
}

function number(value: unknown, label: string, min = 0, integer = false) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min ||
    value > Number.MAX_SAFE_INTEGER || (integer && !Number.isInteger(value))) throw new Error(`Invalid ${label}.`);
}

function uniqueIds(items: unknown[], label: string) {
  const ids = new Set<string>();
  items.forEach((item, i) => {
    const entry = object(item, `${label} ${i + 1}`);
    string(entry.id, `${label} ID`, true);
    if (ids.has(entry.id)) throw new Error(`Duplicate ${label} ID: ${entry.id}.`);
    ids.add(entry.id);
  });
  return ids;
}

function dateKey(value: unknown, label: string) {
  string(value, label);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(Date.parse(value)) ||
    new Date(`${value}T12:00:00Z`).toISOString().slice(0, 10) !== value) throw new Error(`Invalid ${label}.`);
}

function srsState(state: Record<string, unknown>, label: string) {
  if (!['new', 'learning', 'review', 'relearning'].includes(state.status as string)) throw new Error(`Invalid ${label} status: ${state.status}.`);
  for (const key of ['interval', 'dueDate']) number(state[key], `${label} ${key}`);
  number(state.easeFactor, `${label} ease factor`, 1.3);
  for (const key of ['repetition', 'lapses']) number(state[key], `${label} ${key}`, 0, true);
  if (state.lastReviewedAt !== undefined) number(state.lastReviewedAt, `${label} last review date`);
  if (state.learningStep !== undefined) number(state.learningStep, `${label} learning step`, 0, true);
  if (state.introducedOn !== undefined) dateKey(state.introducedOn, `${label} introduction date`);
}

/**
 * Reading quizzes used to share the flashcard schedule. Cards already studied that way
 * start their own reading schedule from the shared one, so no progress is lost.
 */
function splitReadingSchedules(cards: Flashcard[], logs: ReviewLog[]): Flashcard[] {
  const quizzed = new Set(logs.filter((log) => log.studyStyle === 'reading').map((log) => log.cardId));
  return cards.map((card) => card.readingSrs || !quizzed.has(card.id) ? card : { ...card, readingSrs: pickSrs(card) });
}

/** Validates legacy unversioned backups as well as current exports, before any state is replaced. */
export function parseBackup(json: string): PersistedPayload {
  if (json.length > MAX_BACKUP_BYTES) throw new Error('Backup is too large (20 MB maximum).');
  const parsed = object(JSON.parse(json), 'Backup');
  if (parsed.schemaVersion !== undefined && parsed.schemaVersion !== BACKUP_VERSION && parsed.schemaVersion !== 1) {
    throw new Error('This backup version is not supported.');
  }
  if (!Array.isArray(parsed.decks) || !Array.isArray(parsed.cards)) throw new Error('Backup must contain decks and cards arrays.');
  const deckIds = uniqueIds(parsed.decks, 'deck');
  uniqueIds(parsed.cards, 'card');
  for (const raw of parsed.decks) {
    const deck = object(raw, 'Deck');
    for (const key of ['name', 'jpSubtitle', 'description', 'category']) string(deck[key], `Deck ${key}`, key === 'name');
    number(deck.createdAt, 'deck creation date');
  }
  for (const raw of parsed.cards) {
    const card = object(raw, 'Card');
    for (const key of ['deckId', 'kanji', 'furigana', 'meaning', 'partOfSpeech']) {
      string(card[key], `Card ${key}`, ['deckId', 'kanji', 'meaning'].includes(key));
    }
    if (!deckIds.has(card.deckId as string)) throw new Error(`Card ${card.id} refers to a missing deck.`);
    for (const key of ['romaji', 'pitchAccent', 'exampleJa', 'exampleReading', 'exampleEn']) {
      if (card[key] !== undefined) string(card[key], `Card ${key}`);
    }
    number(card.createdAt, 'card createdAt');
    srsState(card, 'card');
    if (card.readingSrs !== undefined) srsState(object(card.readingSrs, 'Reading schedule'), 'reading schedule');
  }
  const logs = parsed.reviewLogs ?? [];
  if (!Array.isArray(logs)) throw new Error('Review history must be an array.');
  uniqueIds(logs, 'review');
  for (const raw of logs) {
    const log = object(raw, 'Review');
    for (const key of ['cardId', 'deckId']) string(log[key], `Review ${key}`, true);
    if (![1, 2, 3, 4].includes(log.rating as number)) throw new Error('Invalid review rating.');
    number(log.reviewedAt, 'review date');
    dateKey(log.dateKey, 'review date key');
    if (log.wasNew !== undefined && typeof log.wasNew !== 'boolean') throw new Error('Invalid new card history.');
    if (log.studyStyle !== undefined && !['flashcards', 'reading'].includes(log.studyStyle as string)) throw new Error('Invalid review study style.');
  }
  const pins = parsed.pinnedDeckIds ?? [];
  if (!Array.isArray(pins) || pins.some((id) => typeof id !== 'string' || !deckIds.has(id))) throw new Error('Pinned decks must refer to existing decks.');
  return {
    decks: parsed.decks as Deck[], cards: splitReadingSchedules(parsed.cards as Flashcard[], logs as ReviewLog[]),
    reviewLogs: logs as ReviewLog[], pinnedDeckIds: [...new Set(pins)] as string[],
    settings: validateSettings(parsed.settings ?? {}),
  };
}

export function serializeBackup(payload: PersistedPayload): string {
  return JSON.stringify({ schemaVersion: BACKUP_VERSION, exportedAt: new Date().toISOString(), ...payload }, null, 2);
}
