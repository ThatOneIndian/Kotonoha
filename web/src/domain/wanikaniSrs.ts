import { SrsStage, SrsTier, VocabItem } from './models';

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

/** Fixed WaniKani-style review intervals indexed by target stage (1..8). */
export const STAGE_INTERVAL_MS: Record<Exclude<SrsStage, 0 | 9>, number> = {
  1: 4 * HOUR_MS, // Apprentice I -> 4h
  2: 8 * HOUR_MS, // Apprentice II -> 8h
  3: 23 * HOUR_MS, // Apprentice III -> ~1d
  4: 47 * HOUR_MS, // Apprentice IV -> ~2d
  5: 7 * DAY_MS, // Guru I -> 1w (Passing!)
  6: 14 * DAY_MS, // Guru II -> 2w
  7: 30 * DAY_MS, // Master -> 1mo
  8: 120 * DAY_MS, // Enlightened -> 4mo
};

export const STAGE_NAMES: Record<SrsStage, string> = {
  0: 'Lesson',
  1: 'Apprentice I',
  2: 'Apprentice II',
  3: 'Apprentice III',
  4: 'Apprentice IV',
  5: 'Guru I',
  6: 'Guru II',
  7: 'Master',
  8: 'Enlightened',
  9: 'Burned',
};

export function getItemTier(item: Pick<VocabItem, 'unlocked' | 'srsStage'>): SrsTier {
  if (!item.unlocked) return 'locked';
  if (item.srsStage === 0) return 'lesson';
  if (item.srsStage <= 4) return 'apprentice';
  if (item.srsStage <= 6) return 'guru';
  if (item.srsStage === 7) return 'master';
  if (item.srsStage === 8) return 'enlightened';
  return 'burned';
}

export function isLessonAvailable(item: VocabItem): boolean {
  return item.unlocked && item.srsStage === 0;
}

export function isReviewDue(item: VocabItem, now = Date.now()): boolean {
  return (
    item.unlocked &&
    item.srsStage >= 1 &&
    item.srsStage <= 8 &&
    item.nextReviewAt !== null &&
    item.nextReviewAt <= now
  );
}

/** Promotes a Lesson item (Stage 0) into Apprentice I (Stage 1). */
export function graduateLesson(item: VocabItem, now = Date.now()): VocabItem {
  return {
    ...item,
    unlocked: true,
    srsStage: 1,
    nextReviewAt: now + STAGE_INTERVAL_MS[1],
  };
}

/**
 * Applies WaniKani's stage transition once both Reading & Meaning have been answered:
 * - 0 incorrect answers -> stage + 1
 * - >=1 incorrect answers -> max(1, stage - ceil(incorrectCount / 2) * penaltyFactor)
 *   where penaltyFactor is 2 for Guru+ (stage >= 5) and 1 for Apprentice.
 */
export function applyReviewResult(
  item: VocabItem,
  totalIncorrect: number,
  now = Date.now()
): { nextItem: VocabItem; previousStage: SrsStage; nextStage: SrsStage } {
  const previousStage = item.srsStage;
  let nextStage: SrsStage;

  if (totalIncorrect === 0) {
    nextStage = Math.min(9, previousStage + 1) as SrsStage;
  } else {
    const penaltyFactor = previousStage >= 5 ? 2 : 1;
    const drop = Math.ceil(totalIncorrect / 2) * penaltyFactor;
    nextStage = Math.max(1, previousStage - drop) as SrsStage;
  }

  const nextReviewAt =
    nextStage === 9 || nextStage === 0
      ? null
      : now + STAGE_INTERVAL_MS[nextStage as Exclude<SrsStage, 0 | 9>];

  return {
    previousStage,
    nextStage,
    nextItem: {
      ...item,
      srsStage: nextStage,
      nextReviewAt,
      correctStreak: totalIncorrect === 0 ? item.correctStreak + 1 : 0,
    },
  };
}

/** Maps an Anki card's interval (in days) and queue/type to the closest WaniKani SRS stage. */
export function mapAnkiIntervalToStage(intervalDays: number, isNew = false): SrsStage {
  if (isNew || intervalDays <= 0) return 0; // Lesson
  if (intervalDays < 0.5) return 1; // Apprentice I
  if (intervalDays < 1) return 2; // Apprentice II
  if (intervalDays < 2) return 3; // Apprentice III
  if (intervalDays < 7) return 4; // Apprentice IV
  if (intervalDays < 14) return 5; // Guru I
  if (intervalDays < 30) return 6; // Guru II
  if (intervalDays < 120) return 7; // Master
  if (intervalDays < 180) return 8; // Enlightened
  return 9; // Burned
}

export function nextReviewFromStage(stage: SrsStage, now = Date.now()): number | null {
  if (stage === 0 || stage === 9) return null;
  return now + STAGE_INTERVAL_MS[stage];
}

export function getSrsSpread(items: VocabItem[], now = Date.now()) {
  const counts = {
    lessons: 0,
    reviewsDue: 0,
    locked: 0,
    apprentice: 0,
    guru: 0,
    master: 0,
    enlightened: 0,
    burned: 0,
  };

  for (const item of items) {
    if (isLessonAvailable(item)) counts.lessons += 1;
    if (isReviewDue(item, now)) counts.reviewsDue += 1;
    const tier = getItemTier(item);
    if (tier !== 'lesson') counts[tier] += 1;
  }
  return counts;
}

/**
 * Checks each level in a deck: if >= threshold (default 90%) of Level N items have reached
 * Guru I+ (srsStage >= 5), Level N + 1 items are automatically unlocked into the Lessons queue.
 */
export function unlockEligibleLevels(items: VocabItem[], threshold = 0.9): VocabItem[] {
  const levels = Array.from(new Set(items.map((i) => i.level))).sort((a, b) => a - b);
  const unlockedLevels = new Set<number>();
  if (levels.length > 0) unlockedLevels.add(levels[0]);

  for (let idx = 0; idx < levels.length - 1; idx++) {
    const lvl = levels[idx];
    const levelItems = items.filter((i) => i.level === lvl);
    const guruCount = levelItems.filter((i) => i.srsStage >= 5).length;
    const ratio = levelItems.length > 0 ? guruCount / levelItems.length : 0;
    if (unlockedLevels.has(lvl) && ratio >= threshold) {
      unlockedLevels.add(levels[idx + 1]);
    }
  }

  return items.map((item) =>
    !item.unlocked && unlockedLevels.has(item.level) ? { ...item, unlocked: true } : item
  );
}

export function getCurrentLevelSummary(items: VocabItem[], threshold = 0.9) {
  const levels = Array.from(new Set(items.map((i) => i.level))).sort((a, b) => a - b);
  let activeLevel = levels[0] ?? 1;

  for (const lvl of levels) {
    const levelItems = items.filter((i) => i.level === lvl);
    const guruRatio =
      levelItems.length > 0
        ? levelItems.filter((i) => i.srsStage >= 5).length / levelItems.length
        : 0;
    activeLevel = lvl;
    if (guruRatio < threshold) break;
  }

  const levelItems = items.filter((i) => i.level === activeLevel);
  const guruCount = levelItems.filter((i) => i.srsStage >= 5).length;
  const requiredGuru = Math.ceil(levelItems.length * threshold);

  return {
    level: activeLevel,
    total: levelItems.length,
    guruCount,
    requiredGuru,
    items: levelItems,
  };
}
