import { SrsStage, SrsTier, StudyGroup, VocabItem } from './models';

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

export const STAGE_INTERVAL_MS: Record<Exclude<SrsStage, 0 | 9>, number> = {
  1: 4 * HOUR_MS,
  2: 8 * HOUR_MS,
  3: 23 * HOUR_MS,
  4: 47 * HOUR_MS,
  5: 7 * DAY_MS,
  6: 14 * DAY_MS,
  7: 30 * DAY_MS,
  8: 120 * DAY_MS,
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

export function graduateLesson(item: VocabItem, now = Date.now()): VocabItem {
  return {
    ...item,
    unlocked: true,
    srsStage: 1,
    nextReviewAt: now + STAGE_INTERVAL_MS[1],
  };
}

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

export function mapAnkiIntervalToStage(intervalDays: number, isNew = false): SrsStage {
  if (isNew || intervalDays <= 0) return 0;
  if (intervalDays < 0.5) return 1;
  if (intervalDays < 1) return 2;
  if (intervalDays < 2) return 3;
  if (intervalDays < 7) return 4;
  if (intervalDays < 14) return 5;
  if (intervalDays < 30) return 6;
  if (intervalDays < 120) return 7;
  if (intervalDays < 180) return 8;
  return 9;
}

export function nextReviewFromStage(stage: SrsStage, now = Date.now()): number | null {
  if (stage === 0 || stage === 9) return null;
  return now + STAGE_INTERVAL_MS[stage];
}

/**
 * Evaluates unlock rules INDEPENDENTLY per StudyGroup:
 * - `'open'` groups (like class handouts) unlock 100% of their items immediately.
 * - `'leveled'` groups (like JLPT N5/N3 tracks) unlock Unit N+1 within that group when >= threshold of Unit N reaches Guru I+.
 */
export function unlockEligibleUnits(
  items: VocabItem[],
  groups: StudyGroup[],
  threshold = 0.9
): VocabItem[] {
  const groupMap = new Map(groups.map((g) => [g.id, g]));
  const unlockedKeys = new Set<string>(); // `${groupId}:${unitNumber}`

  for (const group of groups) {
    if (group.progressionMode === 'open') continue;
    const groupItems = items.filter((i) => i.groupId === group.id);
    const units = Array.from(new Set(groupItems.map((i) => i.unitNumber))).sort((a, b) => a - b);
    if (units.length > 0) unlockedKeys.add(`${group.id}:${units[0]}`);

    for (let idx = 0; idx < units.length - 1; idx++) {
      const unit = units[idx];
      const unitItems = groupItems.filter((i) => i.unitNumber === unit);
      const guruCount = unitItems.filter((i) => i.srsStage >= 5).length;
      const ratio = unitItems.length > 0 ? guruCount / unitItems.length : 0;
      if (unlockedKeys.has(`${group.id}:${unit}`) && ratio >= threshold) {
        unlockedKeys.add(`${group.id}:${units[idx + 1]}`);
      }
    }
  }

  return items.map((item) => {
    const group = groupMap.get(item.groupId);
    if (!group || group.progressionMode === 'open') {
      return item.unlocked ? item : { ...item, unlocked: true };
    }
    const shouldUnlock = unlockedKeys.has(`${item.groupId}:${item.unitNumber}`);
    return !item.unlocked && shouldUnlock ? { ...item, unlocked: true } : item;
  });
}

/** Filters items for either `'global'` (all groups marked `includeInGlobalQueue`) or one specific `groupId`. */
export function filterItemsByScope(
  items: VocabItem[],
  groups: StudyGroup[],
  scope: 'global' | string
): VocabItem[] {
  if (scope !== 'global') {
    return items.filter((i) => i.groupId === scope);
  }
  const activeGroupIds = new Set(
    groups.filter((g) => g.includeInGlobalQueue).map((g) => g.id)
  );
  return items.filter((i) => activeGroupIds.has(i.groupId));
}

export function getSrsSpread(items: VocabItem[], now = Date.now()) {
  const counts = {
    total: items.length,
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
