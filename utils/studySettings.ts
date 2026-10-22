export type StudyStyle = 'flashcards' | 'reading';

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
  /** Reading quiz also asks for the English meaning; both must be right to pass. */
  quizMeaning: boolean;
  studyStyle: StudyStyle;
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

export function validateSettings(value: unknown): StudySettings {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Settings must be an object.');
  }
  const settings = { ...DEFAULT_SETTINGS, ...value } as StudySettings;
  if (typeof settings.userName !== 'string') throw new Error('Invalid display name.');
  for (const key of ['showFuriganaOnFront', 'showRomaji', 'reverseDirection', 'quizMeaning'] as const) {
    if (typeof settings[key] !== 'boolean') throw new Error(`Invalid setting: ${key}.`);
  }
  if (!['flashcards', 'reading'].includes(settings.studyStyle)) throw new Error('Invalid study style.');
  if (!Number.isInteger(settings.dailyNewLimit) || settings.dailyNewLimit < 0 || settings.dailyNewLimit > 1000) {
    throw new Error('Daily new card limit must be a whole number from 0 to 1,000.');
  }
  for (const key of ['learningStepsMinutes', 'relearningStepsMinutes'] as const) {
    const steps = settings[key];
    if (!Array.isArray(steps) || steps.length < 1 || steps.length > 10 ||
      steps.some((n, i) => typeof n !== 'number' || !Number.isFinite(n) || n < 1 || n > 1440 || (i > 0 && n <= steps[i - 1]))) {
      throw new Error('Learning steps must be increasing minutes from 1 to 1,440 (up to 10 steps).');
    }
  }
  for (const key of ['graduatingIntervalDays', 'easyIntervalDays'] as const) {
    if (!Number.isFinite(settings[key]) || settings[key] < 1 || settings[key] > 365) {
      throw new Error('Graduation intervals must be between 1 and 365 days.');
    }
  }
  if (settings.easyIntervalDays < settings.graduatingIntervalDays) throw new Error('Easy interval must be at least the graduation interval.');
  if (!Number.isFinite(settings.startingEase) || settings.startingEase < 1.3 || settings.startingEase > 5) {
    throw new Error('Starting ease must be between 1.3 and 5.');
  }
  return settings;
}
