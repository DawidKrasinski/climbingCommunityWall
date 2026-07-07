// In-memory reference implementation of the server's safety-critical behavior.
// It mirrors the SQL functions (join_partner_request, respond_partner_join,
// refresh_climb_confirmation, enforce_review_gating, recompute_trust_score)
// using the SAME pure rules the client uses. Integration tests assert
// cross-system consistency against it.

import {
  evaluateJoin,
  evaluateRespondJoin,
  type ParticipantStatus,
} from '@/lib/rules/partner';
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
  title: string | null;
  status: 'open' | 'closed' | 'cancelled';
  date: string | null;
  group_conversation_id: string | null;
}
interface Conversation {
  id: string;
  partner_request_id: string | null;
  kind: 'direct' | 'partner_application' | 'partner_group';
  participants: string[];
}
interface RequestParticipant {
  request_id: string;
  user_id: string;
  status: ParticipantStatus;
  conversation_id: string;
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

interface ChatMessage {
  conversation_id: string;
  sender_id: string;
  body: string;
}

export class FakeServer {
  profiles = new Map<string, Profile>();
  requests = new Map<string, PartnerRequest>();
  conversations: Conversation[] = [];
  requestParticipants: RequestParticipant[] = [];
  messages: ChatMessage[] = [];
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
      title: null,
      status: 'open',
      date: null,
      group_conversation_id: null,
      ...opts,
    };
    const group: Conversation = {
      id: this.id('conv'),
      partner_request_id: r.id,
      kind: 'partner_group',
      participants: [author_id],
    };
    this.conversations.push(group);
    r.group_conversation_id = group.id;
    this.requests.set(r.id, r);
    return r;
  }

  block(a: string, b: string) {
    this.blocks.add(`${a}|${b}`);
  }

  private blockedBetween(a: string, b: string) {
    return this.blocks.has(`${a}|${b}`) || this.blocks.has(`${b}|${a}`);
  }

  private participant(requestId: string, userId: string): RequestParticipant | null {
    return (
      this.requestParticipants.find((p) => p.request_id === requestId && p.user_id === userId) ??
      null
    );
  }

  private findApplicationConversation(requestId: string, userId: string): Conversation | null {
    return (
      this.conversations.find(
        (c) =>
          c.partner_request_id === requestId &&
          c.kind === 'partner_application' &&
          c.participants.includes(userId),
      ) ?? null
    );
  }

  /** Mirrors join_partner_request(). Returns the chat the joiner should open. */
  joinRequest(viewerId: string | null, requestId: string): string {
    const request = this.requests.get(requestId) ?? null;
    const existing = request ? this.participant(requestId, viewerId!) : null;
    const decision = evaluateJoin({
      request,
      viewerId,
      viewerBanned: viewerId ? this.profiles.get(viewerId)?.banned : false,
      authorBanned: request ? this.profiles.get(request.author_id)?.banned : false,
      alreadyJoined: !!existing && existing.status !== 'declined',
      blockedEitherWay: !!request && !!viewerId && this.blockedBetween(viewerId, request.author_id),
    });
    if (!decision.allowed) throw new Error(decision.reason);

    if (existing?.status === 'accepted') {
      return request!.group_conversation_id!;
    }

    const application =
      this.findApplicationConversation(requestId, viewerId!) ??
      (() => {
        const conv: Conversation = {
          id: this.id('conv'),
          partner_request_id: requestId,
          kind: 'partner_application',
          participants: [viewerId!, request!.author_id],
        };
        this.conversations.push(conv);
        return conv;
      })();

    if (existing) {
      existing.status = 'pending';
      existing.conversation_id = application.id;
    } else {
      this.requestParticipants.push({
        request_id: requestId,
        user_id: viewerId!,
        status: 'pending',
        conversation_id: application.id,
      });
    }

    return application.id;
  }

  addApplicationMessage(senderId: string, conversationId: string, body: string) {
    this.messages.push({ conversation_id: conversationId, sender_id: senderId, body });
  }

  private joinerHasMessaged(conversationId: string, joinerId: string): boolean {
    return this.messages.some(
      (m) => m.conversation_id === conversationId && m.sender_id === joinerId,
    );
  }

  /** Mirrors respond_partner_join(). Returns group conversation id on accept. */
  respondPartnerJoin(
    authorId: string | null,
    requestId: string,
    joinerId: string,
    accept: boolean,
  ): string | null {
    const request = this.requests.get(requestId);
    if (!request) throw new Error('request_not_found');
    const part = this.participant(requestId, joinerId);
    const decision = evaluateRespondJoin({
      viewerId: authorId,
      authorId: request.author_id,
      participantUserId: joinerId,
      participantStatus: part?.status ?? null,
      joinerHasMessaged: part
        ? this.joinerHasMessaged(part.conversation_id, joinerId)
        : false,
    });
    if (!decision.allowed) throw new Error(decision.reason);

    if (accept) {
      part!.status = 'accepted';
      const group = this.conversations.find((c) => c.id === request.group_conversation_id);
      if (group && !group.participants.includes(joinerId)) {
        group.participants.push(joinerId);
      }
      return request.group_conversation_id;
    }

    part!.status = 'declined';
    return null;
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
