/**
 * Session confirmation and logging rules — mirrors `refresh_session_confirmation` trigger.
 *
 * @see docs/sessions-and-reviews.md
 */

// Session confirmation & creation rules — mirrors refresh_session_confirmation().

export interface SessionParticipantState {
  user_id: string;
  confirmed: boolean;
}

/** Session is trust-bearing when ≥2 participants and all confirmed. */
export function isSessionConfirmed(participants: SessionParticipantState[]): boolean {
  if (participants.length < 2) return false;
  return participants.every((p) => p.confirmed);
}

/** @deprecated use isSessionConfirmed */
export const isClimbConfirmed = isSessionConfirmed;

export interface SessionCreationInput {
  explicitCreate: boolean;
  taggedUserIds: string[];
  sharedActivityConfirmCount: number;
}

/**
 * A climb session MUST exist when any of:
 * 1) activity/session includes tagged users
 * 2) user explicitly creates a session
 * 3) multiple users confirm shared climbing activity
 */
export function mustCreateSession(input: SessionCreationInput): boolean {
  if (input.explicitCreate) return true;
  if (input.taggedUserIds.length > 0) return true;
  if (input.sharedActivityConfirmCount >= 2) return true;
  return false;
}

/** Prevent duplicate sessions for the same participant set on the same date. */
export function sessionParticipantKey(userIds: string[]): string {
  return [...new Set(userIds)].sort().join(':');
}

export interface ActivityInput {
  routeId?: string | null;
  grade?: string | null;
  climbingType?: string | null;
}

/** Multiple routes (activities) belong to one session. */
export function validateActivities(activities: ActivityInput[]): { ok: true } | { ok: false; reason: string } {
  if (activities.length === 0) return { ok: false, reason: 'At least one activity (route send) is required' };
  return { ok: true };
}

export type LogSessionDenialReason =
  | 'not_authenticated'
  | 'no_partners'
  | 'self_tagged'
  | 'duplicate_partners'
  | 'banned'
  | 'no_activities';

export interface LogSessionContext {
  loggerId: string | null;
  partnerIds: string[];
  loggerBanned?: boolean;
  activityCount?: number;
}

export function evaluateLogSession(ctx: LogSessionContext): {
  allowed: boolean;
  reason?: LogSessionDenialReason;
} {
  if (!ctx.loggerId) return { allowed: false, reason: 'not_authenticated' };
  if (ctx.loggerBanned) return { allowed: false, reason: 'banned' };
  if ((ctx.activityCount ?? 1) < 1) return { allowed: false, reason: 'no_activities' };
  if (ctx.partnerIds.length === 0) return { allowed: false, reason: 'no_partners' };
  if (ctx.partnerIds.includes(ctx.loggerId)) return { allowed: false, reason: 'self_tagged' };
  if (new Set(ctx.partnerIds).size !== ctx.partnerIds.length) {
    return { allowed: false, reason: 'duplicate_partners' };
  }
  return { allowed: true };
}

export function canConfirmSession(
  participant: { user_id: string; confirmed: boolean } | null,
  viewerId: string | null,
): boolean {
  if (!participant || !viewerId) return false;
  return participant.user_id === viewerId;
}

/** @deprecated */
export const canConfirm = canConfirmSession;
