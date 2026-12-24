import type { WordStatus } from './align';

export interface StatusCounts {
  total: number;
  correct: number;
  unsure: number;
  wrong: number;
  missing: number;
  pending: number;
}

/**
 * Memorization percentage: correct words divided by all words in the selected range,
 * rounded to a whole number. Unsure, wrong, missing and pending words earn no credit.
 * Unsure words are not counted as wrong.
 */
export function countStatuses(statuses: readonly WordStatus[]): StatusCounts {
  const counts: StatusCounts = { total: statuses.length, correct: 0, unsure: 0, wrong: 0, missing: 0, pending: 0 };
  for (const s of statuses) counts[s]++;
  return counts;
}

export function memorizationPercent(counts: Pick<StatusCounts, 'total' | 'correct'>): number {
  if (counts.total === 0) return 0;
  return Math.round((counts.correct * 100) / counts.total);
}
