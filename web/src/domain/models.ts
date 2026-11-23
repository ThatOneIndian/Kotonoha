export type CardStatus = 'new' | 'learning' | 'review' | 'relearning';

export type Rating = 1 | 2 | 3 | 4; // 1 = Again, 2 = Hard, 3 = Good, 4 = Easy

export type StudyStyle = 'flashcards' | 'reading';

export interface SrsState {
  status: CardStatus;
  interval: number; // Days (fractional for intraday learning steps)
  repetition: number;
  easeFactor: number;
  dueDate: number; // Epoch ms
  lapses: number;
  lastReviewedAt?: number;
  learningStep?: number;
  introducedOn?: string;
}

export interface Flashcard extends SrsState {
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
  createdAt: number;
  readingSrs?: SrsState;
}

export interface Deck {
  id: string;
  name: string;
  jpSubtitle: string;
  description: string;
  category: string;
  createdAt: number;
}

export interface SchedulerSettings {
  learningStepsMinutes: number[];
  relearningStepsMinutes: number[];
  graduatingIntervalDays: number;
  easyIntervalDays: number;
  startingEase: number;
}

export interface StudySettings extends SchedulerSettings {
  userName: string;
  dailyNewLimit: number;
  showFuriganaOnFront: boolean;
  showRomaji: boolean;
  reverseDirection: boolean;
  quizMeaning: boolean;
  studyStyle: StudyStyle;
}

export interface ReviewLog {
  id: string;
  cardId: string;
  deckId: string;
  rating: Rating;
  reviewedAt: number;
  dateKey: string;
  wasNew?: boolean;
  studyStyle?: StudyStyle;
}

export interface PersistedPayload {
  decks: Deck[];
  cards: Flashcard[];
  pinnedDeckIds: string[];
  reviewLogs: ReviewLog[];
  settings: StudySettings;
}

export const DEFAULT_SCHEDULER: SchedulerSettings = {
  learningStepsMinutes: [1, 10],
  relearningStepsMinutes: [10],
  graduatingIntervalDays: 1,
  easyIntervalDays: 4,
  startingEase: 2.5,
};

export const DEFAULT_SETTINGS: StudySettings = {
  ...DEFAULT_SCHEDULER,
  userName: 'student',
  dailyNewLimit: 20,
  showFuriganaOnFront: false,
  showRomaji: true,
  reverseDirection: false,
  quizMeaning: true,
  studyStyle: 'flashcards',
};
