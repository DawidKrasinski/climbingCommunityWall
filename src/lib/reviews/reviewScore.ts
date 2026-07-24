/**
 * Derive stored trust score from raw review ratings (client-side preview).
 *
 * @see docs/sessions-and-reviews.md
 */

import { computeTrustScore } from '@/lib/trust';
import { normalizeRating } from '@/lib/rules/reviews';

/** Simple mean of valid 1–5 star ratings; 0 when none. */
export function averageReviewRating(ratings: readonly number[]): number {
  const valid = ratings
    .map((r) => normalizeRating(r))
    .filter((r): r is number => r !== null);
  if (valid.length === 0) return 0;
  return valid.reduce((sum, r) => sum + r, 0) / valid.length;
}

/** Stored profile score (rating × 10); 5 stars → 50 (displayed as 5.0). */
export function reviewScoreFromRatings(ratings: readonly number[]): number {
  const valid = ratings
    .map((r) => normalizeRating(r))
    .filter((r): r is number => r !== null);
  return computeTrustScore({
    reviewCount: valid.length,
    avgRating: averageReviewRating(valid),
  });
}
