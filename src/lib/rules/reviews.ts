/**
 * Review gating and content normalization — mirrors `enforce_review_gating()` and reviews RLS.
 *
 * @see docs/sessions-and-reviews.md
 */

// Pure decision logic for the review gating system.

export type ReviewDenialReason =
  | 'not_authenticated'
  | 'self_review'
  | 'no_confirmed_climb'
  | 'already_reviewed_for_climb'
  | 'reviewer_banned'
  | 'blocked';

export interface ReviewContext {
  reviewerId: string | null;
  revieweeId: string;
  /** confirmed climb ids shared by both users */
  sharedConfirmedClimbIds: string[];
  /** climb ids the reviewer has already reviewed this reviewee for */
  existingReviewClimbIds?: string[];
  reviewerBanned?: boolean;
  blockedEitherWay?: boolean;
}

export interface ReviewDecision {
  allowed: boolean;
  reason?: ReviewDenialReason;
  /** the climb id the review should attach to, when allowed */
  climbId?: string | null;
}

export function evaluateReview(ctx: ReviewContext): ReviewDecision {
  if (!ctx.reviewerId) return { allowed: false, reason: 'not_authenticated' };
  if (ctx.reviewerBanned) return { allowed: false, reason: 'reviewer_banned' };
  if (ctx.reviewerId === ctx.revieweeId) return { allowed: false, reason: 'self_review' };
  if (ctx.blockedEitherWay) return { allowed: false, reason: 'blocked' };
  if (ctx.sharedConfirmedClimbIds.length === 0) {
    return { allowed: false, reason: 'no_confirmed_climb' };
  }
  const reviewed = new Set(ctx.existingReviewClimbIds ?? []);
  const climbId = ctx.sharedConfirmedClimbIds.find((id) => !reviewed.has(id));
  if (!climbId) return { allowed: false, reason: 'already_reviewed_for_climb' };
  return { allowed: true, climbId };
}

/** Clamp a rating to the valid 1..5 integer range; returns null if unusable. */
export function normalizeRating(value: unknown): number | null {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return null;
  const rounded = Math.round(n);
  if (rounded < 1 || rounded > 5) return null;
  return rounded;
}

export type ReviewUpdateDenialReason =
  | 'not_authenticated'
  | 'not_found'
  | 'not_owner'
  | 'reviewer_banned';

export interface ReviewUpdateContext {
  actorId: string | null;
  review: { id: string; reviewer_id: string } | null;
  reviewerBanned?: boolean;
}

export function evaluateReviewUpdate(ctx: ReviewUpdateContext): {
  allowed: boolean;
  reason?: ReviewUpdateDenialReason;
} {
  if (!ctx.actorId) return { allowed: false, reason: 'not_authenticated' };
  if (ctx.reviewerBanned) return { allowed: false, reason: 'reviewer_banned' };
  if (!ctx.review) return { allowed: false, reason: 'not_found' };
  if (ctx.actorId !== ctx.review.reviewer_id) return { allowed: false, reason: 'not_owner' };
  return { allowed: true };
}

export interface ReviewContentInput {
  rating: unknown;
  tags?: readonly string[];
  comment?: string | null;
}

export interface NormalizedReviewContent {
  rating: number;
  tags: string[];
  comment: string | null;
}

/** Validates rating/tags/comment for create or update. */
export function normalizeReviewContent(input: ReviewContentInput): NormalizedReviewContent | null {
  const rating = normalizeRating(input.rating);
  if (rating === null) return null;

  const tags = [...new Set((input.tags ?? []).map((t) => t.trim()).filter(Boolean))];
  const comment = input.comment?.trim() ? input.comment.trim() : null;

  return { rating, tags, comment };
}
