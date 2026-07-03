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

export function evaluateLogClimb(ctx: LogClimbContext) {
  const { activityCount = 1, ...rest } = ctx;
  return evaluateLogSession({ ...rest, activityCount });
}
