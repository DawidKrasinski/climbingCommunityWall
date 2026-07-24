/**
 * Consent-based tagging for posts, activities, and sessions.
 * Every tag starts pending — no silent tagging.
 *
 * @see supabase/migrations/0005_domain_refactor.sql (tag_invites)
 */

// Consent-based tagging — one model for post / activity / session.

export type TagTargetType = 'post' | 'activity' | 'session';
export type TagInviteStatus = 'pending' | 'accepted' | 'rejected';

export interface TagInvite {
  target_type: TagTargetType;
  target_id: string;
  tagged_user_id: string;
  invited_by: string;
  status: TagInviteStatus;
}

/** No silent tagging — every tag starts pending until accepted. */
export function createTagInviteState(
  targetType: TagTargetType,
  targetId: string,
  taggedUserId: string,
  invitedBy: string,
): TagInvite {
  return {
    target_type: targetType,
    target_id: targetId,
    tagged_user_id: taggedUserId,
    invited_by: invitedBy,
    status: 'pending',
  };
}

export type TagDenialReason = 'self_tag' | 'duplicate' | 'blocked' | 'not_authenticated';

export function evaluateTag(
  inviterId: string | null,
  taggedUserId: string,
  existingTaggedIds: string[],
): { allowed: true } | { allowed: false; reason: TagDenialReason } {
  if (!inviterId) return { allowed: false, reason: 'not_authenticated' };
  if (inviterId === taggedUserId) return { allowed: false, reason: 'self_tag' };
  if (existingTaggedIds.includes(taggedUserId)) return { allowed: false, reason: 'duplicate' };
  return { allowed: true };
}

/** Reject removes tag visibility — caller deletes participant row + sets status rejected. */
export function onTagRejected(): { notifyInviter: true; removeTag: true } {
  return { notifyInviter: true, removeTag: true };
}

export function canRespondToTag(
  invite: Pick<TagInvite, 'tagged_user_id' | 'status'> | null,
  viewerId: string | null,
): boolean {
  if (!invite || !viewerId) return false;
  return invite.tagged_user_id === viewerId && invite.status === 'pending';
}

/** Posts never affect trust — only sessions/activities via confirmation. */
export function tagAffectsTrust(targetType: TagTargetType): boolean {
  return targetType === 'session' || targetType === 'activity';
}
