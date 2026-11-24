export type SrsStage = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export type SrsTier =
  | 'locked'
  | 'lesson'
  | 'apprentice'
  | 'guru'
  | 'master'
  | 'enlightened'
  | 'burned';

export type PromptKind = 'reading' | 'meaning';

export type AnkiProgressMode = 'map_intervals' | 'lessons';

export interface ContextSentence {
  ja: string;
  en: string;
}

export interface VocabDeck {
  id: string;
  name: string;
  jpSubtitle: string;
  description: string;
  source: 'built-in' | 'anki';
  createdAt: number;
}

export interface VocabItem {
  id: string;
  deckId: string;
  level: number;
  word: string; // Kanji / vocabulary expression
  readings: string[]; // Accepted hiragana readings
  meanings: string[]; // Accepted English meanings
  userSynonyms: string[];
  partOfSpeech: string;
  pitchAccent?: string;
  meaningMnemonic?: string;
  readingMnemonic?: string;
  contextSentences: ContextSentence[];
  unlocked: boolean;
  srsStage: SrsStage; // 0 = Lesson, 1..4 = Apprentice, 5..6 = Guru, 7 = Master, 8 = Enlightened, 9 = Burned
  nextReviewAt: number | null; // Epoch ms (null when in Lesson or Burned)
  correctStreak: number;
  ankiIntervalDays?: number;
  createdAt: number;
}

export interface StudySettings {
  userName: string;
  lessonBatchSize: number; // WaniKani default: 5
  guruUnlockThreshold: number; // Default: 0.9 (90% Guru I+ to unlock next level)
  autoPlayAudio: boolean;
  showPitchAccentInReview: boolean;
}

export interface PersistedPayload {
  decks: VocabDeck[];
  items: VocabItem[];
  totalReviewsCompleted: number;
  settings: StudySettings;
}

export const DEFAULT_SETTINGS: StudySettings = {
  userName: 'student',
  lessonBatchSize: 5,
  guruUnlockThreshold: 0.9,
  autoPlayAudio: false,
  showPitchAccentInReview: true,
};
