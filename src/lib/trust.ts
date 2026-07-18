/**
 * Trust / review score display logic — client mirror of SQL `recompute_trust_score()`.
 *
 * Stored value: average review rating × 10 (0 = no reviews yet, 50 = 5.0 stars).
 *
 * @see docs/sessions-and-reviews.md
 * @see supabase/migrations/0013_review_only_trust_score.sql
 */

export interface TrustInputs {
  reviewCount: number;
  avgRating: number; // 0..5
}

/** Coerces a possibly-invalid number to a finite, non-negative value. */
function safeCount(n: number): number {
  return Number.isFinite(n) && n > 0 ? n : 0;
}

/** Average review rating stored as tenths (0 when fewer than 1 review). */
export function computeTrustScore(i: TrustInputs): number {
  const reviewCount = safeCount(i.reviewCount);
  if (reviewCount < 1) return 0;

  const avgRating = Number.isFinite(i.avgRating) ? i.avgRating : 0;
  const clamped = Math.max(0, Math.min(5, avgRating));
  return Math.round(clamped * 10);
}

export function hasReviewScore(stored: number): boolean {
  return Number.isFinite(stored) && stored > 0;
}

/** Display string for a stored score, e.g. 47 → "4.7". */
export function formatReviewScore(stored: number): string {
  return (stored / 10).toFixed(1);
}

/** Anchor colors for review ratings (1.0–5.0). */
export const RATING_COLOR_ANCHORS = [
  { rating: 1.0, color: '#ef4444' },
  { rating: 2.0, color: '#ef4444' },
  { rating: 2.5, color: '#f97316' },
  { rating: 3.0, color: '#f59e0b' },
  { rating: 3.5, color: '#eab308' },
  { rating: 4.0, color: '#a3e635' },
  { rating: 4.5, color: '#22c55e' },
  { rating: 5.0, color: '#2dd4bf' },
] as const;

function parseHex(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  return [
    Number.parseInt(h.slice(0, 2), 16),
    Number.parseInt(h.slice(2, 4), 16),
    Number.parseInt(h.slice(4, 6), 16),
  ];
}

function toHex([r, g, b]: [number, number, number]): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return `#${[r, g, b]
    .map((n) => clamp(n).toString(16).padStart(2, '0'))
    .join('')}`;
}

function lerpHex(a: string, b: string, t: number): string {
  const [ar, ag, ab] = parseHex(a);
  const [br, bg, bb] = parseHex(b);
  return toHex([ar + (br - ar) * t, ag + (bg - ag) * t, ab + (bb - ab) * t]);
}

/** Color for a 0..5 review average; interpolates between anchor stops. */
export function trustColorForRating(rating: number): string {
  const anchors = RATING_COLOR_ANCHORS;
  const r = Math.max(anchors[0].rating, Math.min(anchors[anchors.length - 1].rating, rating));

  if (r <= anchors[0].rating) return anchors[0].color;
  if (r >= anchors[anchors.length - 1].rating) return anchors[anchors.length - 1].color;

  for (let i = 0; i < anchors.length - 1; i++) {
    const left = anchors[i];
    const right = anchors[i + 1];
    if (r <= right.rating) {
      const t = (r - left.rating) / (right.rating - left.rating);
      return lerpHex(left.color, right.color, t);
    }
  }

  return anchors[anchors.length - 1].color;
}

export function trustColor(stored: number): string {
  return trustColorForRating(stored / 10);
}
