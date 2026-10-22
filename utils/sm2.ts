import { DEFAULT_SCHEDULER, SchedulerSettings } from './studySettings';

export type CardStatus = 'new' | 'learning' | 'review' | 'relearning';

export type Rating = 1 | 2 | 3 | 4; // 1 = Again, 2 = Hard, 3 = Good, 4 = Easy

export interface Flashcard {
  id: string;
  deckId: string;
  kanji: string;
  furigana: string;
  romaji?: string;
  meaning: string;
  partOfSpeech: string;
  pitchAccent?: string;
  exampleJa?: string;
  exampleReading?: string;
  exampleEn?: string;
  // Anki SM-2 Scheduling State
  status: CardStatus;
  interval: number; // In days (can be fractional for intraday learning steps, e.g. 1/1440 = 1 min)
  repetition: number;
  easeFactor: number; // Default 2.5, minimum 1.3
  dueDate: number; // Epoch ms
  lapses: number;
  lastReviewedAt?: number;
  createdAt: number;
  learningStep?: number;
  introducedOn?: string;
  /** Separate schedule for the reading quiz. Missing means the card is new in that quiz. */
  readingSrs?: SrsState;
}

export const SRS_KEYS = ['status', 'interval', 'repetition', 'easeFactor', 'dueDate', 'lapses',
  'lastReviewedAt', 'learningStep', 'introducedOn'] as const;
export type SrsState = Pick<Flashcard, typeof SRS_KEYS[number]>;
export type StudyTrack = 'flashcards' | 'reading';

export function pickSrs(card: SrsState): SrsState {
  const state = {} as Record<string, unknown>;
  for (const key of SRS_KEYS) if (card[key] !== undefined) state[key] = card[key];
  return state as unknown as SrsState;
}

/** The card as seen by one study format: reading quizzes use their own schedule. */
export function cardForTrack(card: Flashcard, track: StudyTrack): Flashcard {
  if (track !== 'reading') return card;
  const { lastReviewedAt, learningStep, introducedOn, ...rest } = card;
  return { ...rest, ...(card.readingSrs ?? { status: 'new', interval: 0, repetition: 0,
    easeFactor: card.easeFactor, dueDate: card.createdAt, lapses: 0 }) };
}

const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * MINUTE_MS;

const MIN_EASE = 1.3;
const DEFAULT_EASE = 2.5;

/**
 * Formats an interval in days into a compact Anki-style label (e.g., "<1m", "10m", "1d", "4d", "1.5mo")
 */
export function formatIntervalLabel(intervalDays: number): string {
  const totalMinutes = Math.round(intervalDays * 24 * 60);
  if (totalMinutes < 1) return '<1m';
  if (totalMinutes < 60) return `${totalMinutes}m`;
  const totalHours = Math.round(totalMinutes / 60);
  if (totalHours < 24) return `${totalHours}h`;
  const days = Math.round(intervalDays * 10) / 10;
  if (days < 30) {
    return Number.isInteger(days) ? `${days}d` : `${days.toFixed(1)}d`;
  }
  if (days < 365) {
    const months = (days / 30).toFixed(1);
    return months.endsWith('.0') ? `${Math.round(days / 30)}mo` : `${months}mo`;
  }
  const years = (days / 365).toFixed(1);
  return `${years}y`;
}

/**
 * Computes the next SM-2 scheduling state for a given card and user rating (1=Again, 2=Hard, 3=Good, 4=Easy).
 */
export function scheduleCard(
  card: Flashcard,
  rating: Rating,
  now: number = Date.now(),
  settings: SchedulerSettings = DEFAULT_SCHEDULER
): Pick<Flashcard, 'status' | 'interval' | 'repetition' | 'easeFactor' | 'dueDate' | 'lapses' | 'lastReviewedAt' | 'learningStep'> {
  const ease = card.status === 'new' ? settings.startingEase : Math.max(MIN_EASE, card.easeFactor || DEFAULT_EASE);
  const result = (status: CardStatus, interval: number, repetition: number,
    easeFactor = ease, lapses = card.lapses, learningStep?: number) => ({
    status, interval: Math.min(interval, 36500), repetition, easeFactor,
    dueDate: now + Math.min(interval, 36500) * DAY_MS, lapses, lastReviewedAt: now, learningStep,
  });
  if (card.status !== 'review') {
    const relearning = card.status === 'relearning';
    const steps = relearning ? settings.relearningStepsMinutes : settings.learningStepsMinutes;
    const status = relearning ? 'relearning' : 'learning';
    const step = Math.min(card.learningStep ?? 0, steps.length - 1);
    if (rating === 1) return result(status, steps[0] / 1440, 0, ease, card.lapses, 0);
    if (rating === 2) {
      const minutes = step === 0 && steps.length > 1 ? (steps[0] + steps[1]) / 2 : steps[step] * 1.5;
      return result(status, minutes / 1440, 0, ease, card.lapses, step);
    }
    if (rating === 3 && step + 1 < steps.length) {
      return result(status, steps[step + 1] / 1440, 0, ease, card.lapses, step + 1);
    }
    return result('review', rating === 4 ? settings.easyIntervalDays : settings.graduatingIntervalDays, 1);
  }
  const interval = Math.max(1, card.interval);
  if (rating === 1) {
    return result('relearning', settings.relearningStepsMinutes[0] / 1440, 0,
      Math.max(MIN_EASE, ease - 0.2), card.lapses + 1, 0);
  }
  const goodInterval = Math.max(interval + 1, Math.round(interval * ease));
  if (rating === 2) return result('review', Math.max(interval + 1, Math.round(interval * 1.2)),
    card.repetition + 1, Math.max(MIN_EASE, ease - 0.15));
  if (rating === 3) return result('review', goodInterval, card.repetition + 1);
  return result('review', Math.max(goodInterval + 1, Math.round(interval * ease * 1.3)),
    card.repetition + 1, ease + 0.15);
}

/**
 * Returns formatted next-interval labels for all 4 Anki buttons so the user sees exact consequences before tapping.
 */
export function previewCardIntervals(
  card: Flashcard,
  now: number = Date.now(),
  settings: SchedulerSettings = DEFAULT_SCHEDULER
): Record<Rating, string> {
  return {
    1: formatIntervalLabel(scheduleCard(card, 1, now, settings).interval),
    2: formatIntervalLabel(scheduleCard(card, 2, now, settings).interval),
    3: formatIntervalLabel(scheduleCard(card, 3, now, settings).interval),
    4: formatIntervalLabel(scheduleCard(card, 4, now, settings).interval),
  };
}

/**
 * Checks if a card is due for study right now.
 */
export function isCardDue(card: Flashcard, now: number = Date.now()): boolean {
  if (card.status === 'new') return true;
  return card.dueDate <= now;
}

/**
 * Checks if a card is considered "Mastered" (graduated review card with interval >= 7 days)
 */
export function isCardMastered(card: Flashcard): boolean {
  return card.status === 'review' && card.interval >= 7;
}
