// In-memory reference implementation of the server's safety-critical behavior.
// It mirrors the SQL functions (join_partner_request, refresh_climb_confirmation,
// enforce_review_gating, recompute_trust_score) using the SAME pure rules the
// client uses. Integration tests assert cross-system consistency against it.

import { evaluateJoin } from '@/lib/rules/partner';
import { evaluateReview, evaluateReviewUpdate, normalizeReviewContent } from '@/lib/rules/reviews';
import { isClimbConfirmed, evaluateLogClimb } from '@/lib/rules/climbs';
import { computeTrustScore } from '@/lib/trust';

interface Profile {
  id: string;
  banned: boolean;
  createdAt: string;
}
interface PartnerRequest {
  id: string;
  author_id: string;
  status: 'open' | 'closed' | 'cancelled';
  date: string | null;
}
interface Conversation {
  id: string;
  partner_request_id: string;
  participants: string[];
}
interface Climb {
  id: string;
  logged_by: string;
  participants: { user_id: string; confirmed: boolean }[];
}
interface Review {
  id: string;
  reviewer_id: string;
  reviewee_id: string;
  climb_id: string | null;
  rating: number;
}

export class FakeServer {
  profiles = new Map<string, Profile>();
  requests = new Map<string, PartnerRequest>();
  conversations: Conversation[] = [];
  climbs = new Map<string, Climb>();
  reviews: Review[] = [];
  blocks = new Set<string>(); // `${a}|${b}`
  private seq = 0;

  private id(prefix: string) {
    this.seq += 1;
    return `${prefix}${this.seq}`;
  }

  addProfile(id: string, opts: Partial<Profile> = {}): Profile {
    const p: Profile = { id, banned: false, createdAt: '2020-01-01T00:00:00Z', ...opts };
    this.profiles.set(id, p);
    return p;
  }

  addRequest(author_id: string, opts: Partial<PartnerRequest> = {}): PartnerRequest {
    const r: PartnerRequest = {
      id: this.id('req'),
      author_id,
      status: 'open',
      date: null,
      ...opts,
    };
    this.requests.set(r.id, r);
    return r;
  }

  block(a: string, b: string) {
    this.blocks.add(`${a}|${b}`);
  }

  private blockedBetween(a: string, b: string) {
    return this.blocks.has(`${a}|${b}`) || this.blocks.has(`${b}|${a}`);
  }

  /** Mirrors join_partner_request(). Throws on denial, returns conversation id. */
  joinRequest(viewerId: string | null, requestId: string): string {
    const request = this.requests.get(requestId) ?? null;
    const decision = evaluateJoin({
      request,
      viewerId,
      viewerBanned: viewerId ? this.profiles.get(viewerId)?.banned : false,
      authorBanned: request ? this.profiles.get(request.author_id)?.banned : false,
      alreadyJoined: !!request && this.findConversation(requestId, viewerId!) !== null,
      blockedEitherWay: !!request && !!viewerId && this.blockedBetween(viewerId, request.author_id),
    });
    if (!decision.allowed) throw new Error(decision.reason);

    // reuse existing conversation (no duplicates)
    const existing = this.findConversation(requestId, viewerId!);
    if (existing) return existing.id;

    const conv: Conversation = {
      id: this.id('conv'),
      partner_request_id: requestId,
      participants: [viewerId!, request!.author_id],
    };
    this.conversations.push(conv);
    return conv.id;
  }

  private findConversation(requestId: string, userId: string): Conversation | null {
    return (
      this.conversations.find(
        (c) => c.partner_request_id === requestId && c.participants.includes(userId),
      ) ?? null
    );
  }

  /** Mirrors logging a climb + tagging partners (logger auto-confirmed). */
  logClimb(loggerId: string | null, partnerIds: string[]): string {
    const decision = evaluateLogClimb({
      loggerId,
      partnerIds,
      loggerBanned: loggerId ? this.profiles.get(loggerId)?.banned : false,
    });
    if (!decision.allowed) throw new Error(decision.reason);
    const climb: Climb = {
      id: this.id('climb'),
      logged_by: loggerId!,
      participants: [
        { user_id: loggerId!, confirmed: true },
        ...partnerIds.map((u) => ({ user_id: u, confirmed: false })),
      ],
    };
    this.climbs.set(climb.id, climb);
    return climb.id;
  }

  /** Mirrors confirming participation (idempotent). */
  confirmClimb(userId: string, climbId: string) {
    const climb = this.climbs.get(climbId);
    if (!climb) throw new Error('climb_not_found');
    const p = climb.participants.find((x) => x.user_id === userId);
    if (!p) throw new Error('not_a_participant');
    p.confirmed = true; // idempotent
  }

  isClimbConfirmed(climbId: string): boolean {
    const climb = this.climbs.get(climbId);
    return climb ? isClimbConfirmed(climb.participants) : false;
  }

  private sharedConfirmedClimbs(a: string, b: string): string[] {
    return [...this.climbs.values()]
      .filter(
        (c) =>
          this.isClimbConfirmed(c.id) &&
          c.participants.some((p) => p.user_id === a) &&
          c.participants.some((p) => p.user_id === b),
      )
      .map((c) => c.id);
  }

  /** Mirrors enforce_review_gating() + unique(reviewer,reviewee,climb). */
  addReview(reviewerId: string | null, revieweeId: string, rating: number): string {
    const existing = this.reviews
      .filter((r) => r.reviewer_id === reviewerId && r.reviewee_id === revieweeId)
      .map((r) => r.climb_id!)
      .filter(Boolean);
    const decision = evaluateReview({
      reviewerId,
      revieweeId,
      sharedConfirmedClimbIds: this.sharedConfirmedClimbs(reviewerId ?? '', revieweeId),
      existingReviewClimbIds: existing,
      reviewerBanned: reviewerId ? this.profiles.get(reviewerId)?.banned : false,
      blockedEitherWay:
        !!reviewerId && this.blockedBetween(reviewerId, revieweeId),
    });
    if (!decision.allowed) throw new Error(decision.reason);
    const review: Review = {
      id: this.id('rev'),
      reviewer_id: reviewerId!,
      reviewee_id: revieweeId,
      climb_id: decision.climbId ?? null,
      rating,
    };
    this.reviews.push(review);
    return review.id;
  }

  /** Mirrors reviews UPDATE (author only, rating 1–5). */
  updateReview(actorId: string | null, reviewId: string, rating: number): void {
    const review = this.reviews.find((r) => r.id === reviewId) ?? null;
    const decision = evaluateReviewUpdate({
      actorId,
      review: review ? { id: review.id, reviewer_id: review.reviewer_id } : null,
      reviewerBanned: actorId ? this.profiles.get(actorId)?.banned : false,
    });
    if (!decision.allowed) throw new Error(decision.reason);
    const content = normalizeReviewContent({ rating });
    if (!content) throw new Error('invalid_rating');
    review!.rating = content.rating;
  }

  /** Mirrors recompute_trust_score() (reviews from banned users excluded). */
  trustScore(userId: string): number {
    const reviews = this.reviews.filter(
      (r) => r.reviewee_id === userId && !this.profiles.get(r.reviewer_id)?.banned,
    );
    const reviewCount = reviews.length;
    const avgRating = reviewCount ? reviews.reduce((s, r) => s + r.rating, 0) / reviewCount : 0;
    return computeTrustScore({
      reviewCount,
      avgRating,
    });
  }
}
