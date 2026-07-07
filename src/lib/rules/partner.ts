// Pure decision logic for the partner-matching system.
// Mirrors the server-side checks in join_partner_request() / RLS so the client
// can fail fast and tests can assert behavior deterministically.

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
