// Client-side mirror of the SQL recompute_trust_score() function.
// Used for live previews; the database remains the source of truth.

export interface TrustInputs {
  reviewCount: number;
  avgRating: number; // 0..5
  confirmedClimbs: number;
  contributions: number; // routes + areas authored
  certifications: number;
  accountAgeDays: number;
}

export const TRUST_WEIGHTS = {
  reviews: 40,
  confirmedClimbs: 25,
  contributions: 20,
  certifications: 10,
  accountAge: 5,
} as const;

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

/** Coerces a possibly-invalid number to a finite, non-negative value. */
function safeCount(n: number): number {
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export function computeTrustScore(i: TrustInputs): number {
  const reviewCount = safeCount(i.reviewCount);
  // avgRating only counts when there is at least one review; clamp to 0..5.
  const avgRating = reviewCount > 0 ? Math.max(0, Math.min(5, i.avgRating)) : 0;
  const confirmedClimbs = safeCount(i.confirmedClimbs);
  const contributions = safeCount(i.contributions);
  const certifications = safeCount(i.certifications);
  const accountAgeDays = safeCount(i.accountAgeDays);

  const score =
    TRUST_WEIGHTS.reviews * (avgRating / 5) * clamp01(reviewCount / 10) +
    TRUST_WEIGHTS.confirmedClimbs * clamp01(confirmedClimbs / 20) +
    TRUST_WEIGHTS.contributions * clamp01(contributions / 15) +
    TRUST_WEIGHTS.certifications * clamp01(certifications / 3) +
    TRUST_WEIGHTS.accountAge * clamp01(accountAgeDays / 365);

  return Math.round(Math.max(0, Math.min(100, score)));
}

export function trustColor(score: number): string {
  return score >= 85 ? '#22c55e' : score >= 65 ? '#f59e0b' : '#ef4444';
}
