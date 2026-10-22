import type { ReviewLog } from './backup';
import type { Flashcard } from './sm2';
import { cardForTrack, isCardDue } from './sm2';
import type { StudySettings, StudyStyle } from './studySettings';
import { canQuizReading } from './reading';

export function localDateKey(timestamp = Date.now()): string {
  const d = new Date(timestamp);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function remainingNewAllowance(cards: Flashcard[], logs: ReviewLog[], limit: number, now = Date.now()) {
  const today = localDateKey(now);
  const introduced = new Set(cards.filter((card) => card.introducedOn === today).map((card) => card.id));
  logs.filter((log) => log.dateKey === today && log.wasNew).forEach((log) => introduced.add(log.cardId));
  return Math.max(0, limit - introduced.size);
}

export function buildStudyQueue(cards: Flashcard[], logs: ReviewLog[], settings: StudySettings,
  deckId = 'all', mode: 'due' | 'cram' = 'due', style: StudyStyle = settings.studyStyle, now = Date.now()): Flashcard[] {
  const scoped = cards.filter((card) => (deckId === 'all' || card.deckId === deckId) &&
    (style !== 'reading' || canQuizReading(card))).map((card) => cardForTrack(card, style));
  if (mode === 'cram') return scoped;
  const due = scoped.filter((card) => isCardDue(card, now));
  const byDate = (a: Flashcard, b: Flashcard) => a.dueDate - b.dueDate;
  return [
    ...due.filter((card) => card.status === 'learning' || card.status === 'relearning').sort(byDate),
    ...due.filter((card) => card.status === 'review').sort(byDate),
    ...due.filter((card) => card.status === 'new').sort((a, b) => a.createdAt - b.createdAt)
      .slice(0, remainingNewAllowance(cards, logs, settings.dailyNewLimit, now)),
  ];
}

export function reviewStats(logs: ReviewLog[], now = Date.now()) {
  const cutoff = new Date(now);
  cutoff.setHours(0, 0, 0, 0);
  cutoff.setDate(cutoff.getDate() - 6);
  const recent = logs.filter((log) => log.reviewedAt >= cutoff.getTime() && log.reviewedAt <= now);
  const rate = (entries: ReviewLog[]) => entries.length ? Math.round(entries.filter((log) => log.rating >= 3).length / entries.length * 100) : null;
  return { recentRate: rate(recent), recentCount: recent.length, historyRate: rate(logs), historyCount: logs.length,
    todayCount: logs.filter((log) => log.dateKey === localDateKey(now)).length };
}
