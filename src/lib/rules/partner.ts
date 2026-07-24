/**
 * Partner-matching decision logic — mirrors `join_partner_request` / `respond_partner_join` RPC.
 *
 * @see docs/partner-requests.md
 */

// Pure decision logic for the partner-matching system.

import { isPastDate } from '@/lib/validation/dates';

export type JoinDenialReason =
  | 'not_authenticated'
  | 'request_not_found'
  | 'own_request'
  | 'request_closed'
  | 'request_expired'
  | 'blocked'
  | 'author_banned'
  | 'user_banned';

export interface JoinContext {
  request: {
    id: string;
    author_id: string;
    status: 'open' | 'closed' | 'cancelled';
    date: string | null;
  } | null;
  viewerId: string | null;
  viewerBanned?: boolean;
  authorBanned?: boolean;
  alreadyJoined?: boolean;
  /** true if either user has blocked the other */
  blockedEitherWay?: boolean;
  now?: Date;
}

export interface JoinDecision {
  allowed: boolean;
  reason?: JoinDenialReason;
  /** When true, the join is a no-op that reuses the existing conversation. */
  alreadyJoined?: boolean;
}

/**
 * Whether the viewer may join this partner request.
 * Re-joining is allowed and flagged via `alreadyJoined` for idempotent UI.
 */
export function evaluateJoin(ctx: JoinContext): JoinDecision {
  if (!ctx.viewerId) return deny('not_authenticated');
  if (ctx.viewerBanned) return deny('user_banned');
  if (!ctx.request) return deny('request_not_found');
  if (ctx.authorBanned) return deny('author_banned');
  if (ctx.request.author_id === ctx.viewerId) return deny('own_request');
  if (ctx.request.status !== 'open') return deny('request_closed');
  if (ctx.request.date && isPastDate(ctx.request.date, ctx.now)) return deny('request_expired');
  if (ctx.blockedEitherWay) return deny('blocked');
  // Re-joining is idempotent: allowed, but flagged so callers can reuse state.
  return { allowed: true, alreadyJoined: !!ctx.alreadyJoined };
}

function deny(reason: JoinDenialReason): JoinDecision {
  return { allowed: false, reason };
}

/** A request is considered active (joinable / shown in feed) when open and not past. */
export function isRequestActive(
  request: { status: string; date: string | null },
  now: Date = new Date(),
): boolean {
  if (request.status !== 'open') return false;
  if (request.date && isPastDate(request.date, now)) return false;
  return true;
}

export type ParticipantStatus = 'pending' | 'accepted' | 'declined';

export type ConversationKind = 'direct' | 'partner_application' | 'partner_group';

export type RespondJoinDenialReason =
  | 'not_authenticated'
  | 'not_author'
  | 'not_pending'
  | 'participant_not_found'
  | 'joiner_has_not_messaged';

export interface RespondJoinContext {
  viewerId: string | null;
  authorId: string;
  participantUserId: string;
  participantStatus: ParticipantStatus | null;
  /** Author may respond only after the joiner has sent at least one message. */
  joinerHasMessaged?: boolean;
}

export interface RespondJoinDecision {
  allowed: boolean;
  reason?: RespondJoinDenialReason;
}

/** Author may accept or decline after the joiner has introduced themselves in chat. */
export function evaluateRespondJoin(ctx: RespondJoinContext): RespondJoinDecision {
  if (!ctx.viewerId) return { allowed: false, reason: 'not_authenticated' };
  if (!ctx.participantStatus) return { allowed: false, reason: 'participant_not_found' };
  if (ctx.viewerId !== ctx.authorId) return { allowed: false, reason: 'not_author' };
  if (ctx.participantStatus !== 'pending') return { allowed: false, reason: 'not_pending' };
  if (!ctx.joinerHasMessaged) return { allowed: false, reason: 'joiner_has_not_messaged' };
  return { allowed: true };
}

/** Title shown in the conversation list. */
export function conversationListTitle(opts: {
  kind: ConversationKind | string;
  requestTitle: string | null;
  otherName: string | null;
}): string {
  if (opts.kind === 'partner_group') {
    return opts.requestTitle?.trim() || 'Partner group';
  }
  return opts.otherName?.trim() || '—';
}

/** Hide 1:1 application threads once the author has decided. */
export function shouldShowApplicationConversation(
  status: ParticipantStatus | null | undefined,
): boolean {
  return status === 'pending';
}

export type PartnerCardCTA = 'open_group' | 'join_message';

/** Which primary action the partner card should show for the current viewer. */
export function partnerCardCTA(opts: {
  isAuthor: boolean;
  viewerStatus: ParticipantStatus | null;
}): PartnerCardCTA {
  if (opts.isAuthor || opts.viewerStatus === 'accepted') return 'open_group';
  return 'join_message';
}
