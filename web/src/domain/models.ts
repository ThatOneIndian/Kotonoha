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

export type GroupCategory = 'class' | 'jlpt' | 'anki' | 'custom';

export type JlptBadge = 'N5' | 'N4' | 'N3' | 'N2' | 'N1';

/**
 * - `open`: Every item in the group is unlocked into Lessons immediately (ideal for class lists like JAPN 3001 Lesson 6).
 * - `leveled`: Unit N+1 within THIS group unlocks once 90% of Unit N reaches Guru I+ (Bunpro / WaniKani track style).
 */
export type GroupProgressionMode = 'open' | 'leveled';

export type AnkiProgressMode = 'map_intervals' | 'lessons';

export interface ContextSentence {
  ja: string;
  en: string;
}

export interface StudyGroup {
  id: string;
  name: string;
  jpSubtitle: string;
  description: string;
  category: GroupCategory;
  jlptBadge?: JlptBadge;
  progressionMode: GroupProgressionMode;
  includeInGlobalQueue: boolean;
  shareCode?: string;
  createdAt: number;
}

export interface VocabItem {
  id: string;
  groupId: string;
  unitNumber: number; // Lesson / Chapter / Tier inside its own StudyGroup
  word: string;
  readings: string[];
  meanings: string[];
  userSynonyms: string[];
  partOfSpeech: string;
  pitchAccent?: string;
  usageNote?: string;
  meaningMnemonic?: string;
  readingMnemonic?: string;
  contextSentences: ContextSentence[];
  unlocked: boolean;
  srsStage: SrsStage; // 0 = Lesson, 1..4 = Apprentice, 5..6 = Guru, 7 = Master, 8 = Enlightened, 9 = Burned
  nextReviewAt: number | null;
  correctStreak: number;
  ankiIntervalDays?: number;
  createdAt: number;
}

export interface StudySettings {
  userName: string;
  lessonBatchSize: number;
  guruUnlockThreshold: number;
  showPitchAccentInReview: boolean;
}

export interface PersistedPayload {
  groups: StudyGroup[];
  items: VocabItem[];
  totalReviewsCompleted: number;
  settings: StudySettings;
}

export const DEFAULT_SETTINGS: StudySettings = {
  userName: 'student',
  lessonBatchSize: 5,
  guruUnlockThreshold: 0.9,
  showPitchAccentInReview: true,
};
