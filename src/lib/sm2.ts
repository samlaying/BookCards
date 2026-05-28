import type { LearningRecord, LearningStatus } from "./types";

// ============================================================
// SM-2 Spaced Repetition Algorithm
// ============================================================

/**
 * Quality response mapping:
 *   0 — complete blackout
 *   1 — wrong, but recognised upon seeing the answer
 *   2 — wrong, but the answer seemed easy to recall
 *   3 — correct with serious difficulty
 *   4 — correct after some hesitation
 *   5 — perfect response
 *
 * LearningStatus mapping:
 *   0-2 → fuzzy   (reset progress)
 *   3   → remember
 *   4-5 → mastered
 */

export interface SM2Result {
  easiness_factor: number;
  interval_days: number;
  repetitions: number;
  next_review_date: string; // ISO-8601
}

export function qualityToStatus(quality: number): LearningStatus {
  if (quality <= 2) return "fuzzy";
  if (quality === 3) return "remember";
  return "mastered";
}

/**
 * Core SM-2 calculation.
 *
 * @param quality    Response quality 0-5
 * @param currentEF  Current easiness factor (default 2.5)
 * @param currentInterval  Current interval in days
 * @param currentRepetitions  Current repetition count
 * @returns Updated SM-2 parameters with next_review_date
 */
export function calculateNextReview(
  quality: number,
  currentEF: number = 2.5,
  currentInterval: number = 0,
  currentRepetitions: number = 0,
): SM2Result {
  // Clamp quality
  quality = Math.max(0, Math.min(5, quality));

  let ef = currentEF;
  let interval = currentInterval;
  let repetitions = currentRepetitions;

  if (quality >= 3) {
    // Correct response — advance interval
    if (repetitions === 0) {
      interval = 1;
    } else if (repetitions === 1) {
      interval = 6;
    } else {
      interval = Math.round(currentInterval * ef);
    }
    repetitions += 1;
  } else {
    // Incorrect — reset repetitions, but keep interval = 1
    repetitions = 0;
    interval = 1;
  }

  // Update easiness factor
  ef =
    ef +
    (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));

  // EF lower bound is 1.3
  if (ef < 1.3) ef = 1.3;

  const nextReviewDate = new Date();
  nextReviewDate.setDate(nextReviewDate.getDate() + interval);

  return {
    easiness_factor: Math.round(ef * 100) / 100,
    interval_days: interval,
    repetitions,
    next_review_date: nextReviewDate.toISOString(),
  };
}

/**
 * Compute review priority for a single record.
 * Higher value = higher priority.
 * Formula: overdue_days * (2.5 - EF)
 * Overdue cards with lower EF (harder) get higher priority.
 */
export function getReviewPriority(record: LearningRecord): number {
  const now = new Date();
  const nextReview = new Date(record.next_review_date);
  const overdueMs = now.getTime() - nextReview.getTime();
  const overdueDays = overdueMs / (1000 * 60 * 60 * 24);

  // Only overdue items get positive priority
  if (overdueDays <= 0) return 0;

  const efFactor = 2.5 - record.easiness_factor;
  return Math.round(overdueDays * Math.max(efFactor, 0.1) * 100) / 100;
}

/**
 * Get all cards that are due for review today.
 * Returns records sorted by priority (highest first).
 */
export function getDueCards(records: LearningRecord[]): LearningRecord[] {
  const today = new Date();
  today.setHours(23, 59, 59, 999);

  return records
    .filter((r) => new Date(r.next_review_date) <= today && r.status !== "new")
    .sort((a, b) => getReviewPriority(b) - getReviewPriority(a));
}

/**
 * Select new (unseen) cards up to the daily goal.
 * New cards are those with status "new" or that have no learning record.
 */
export function getNewCardsForToday(
  records: LearningRecord[],
  dailyGoal: number,
): LearningRecord[] {
  const reviewedToday = records.filter(
    (r) => r.status !== "new" && r.review_count > 0,
  ).length;

  const remaining = Math.max(0, dailyGoal - reviewedToday);
  const newCards = records.filter((r) => r.status === "new");

  return newCards.slice(0, remaining);
}

/**
 * Convenience — given a quality response, compute the full updated record.
 */
export function applyReviewToRecord(
  record: LearningRecord,
  quality: number,
): LearningRecord {
  const result = calculateNextReview(
    quality,
    record.easiness_factor,
    record.interval_days,
    record.repetitions,
  );

  return {
    ...record,
    status: qualityToStatus(quality),
    easiness_factor: result.easiness_factor,
    interval_days: result.interval_days,
    repetitions: result.repetitions,
    next_review_date: result.next_review_date,
    last_reviewed_at: new Date().toISOString(),
    review_count: record.review_count + 1,
  };
}
