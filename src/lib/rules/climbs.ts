/**
 * Backward-compatible aliases for session logging (`LogClimbScreen` still uses "climb" naming).
 *
 * @see docs/sessions-and-reviews.md
 * @see ./sessions.ts for canonical rules
 */

// Backward-compatible re-exports — prefer ./sessions.ts
import {
  evaluateLogSession,
  type LogSessionContext,
  type LogSessionDenialReason,
} from './sessions';

export {
  isSessionConfirmed as isClimbConfirmed,
  canConfirmSession as canConfirm,
  type SessionParticipantState as ClimbParticipantState,
} from './sessions';

export type LogClimbContext = LogSessionContext & { activityCount?: number };
export type LogClimbDenialReason = LogSessionDenialReason;

/** Delegates to session logging rules; `activityCount` defaults to 1. */
export function evaluateLogClimb(ctx: LogClimbContext) {
  const { activityCount = 1, ...rest } = ctx;
  return evaluateLogSession({ ...rest, activityCount });
}
