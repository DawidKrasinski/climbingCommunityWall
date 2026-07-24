/**
 * Credential photo visibility — unverified certs hide media from public profile.
 */

import type { VerificationStatus } from '@/lib/supabase/database.types';

/** Certificate photos are public only after moderation (community or verified). */
export function visibleCredentialMediaUrls(
  verification: VerificationStatus,
  mediaUrls: readonly string[],
): string[] {
  if (verification === 'unverified' || mediaUrls.length === 0) return [];
  return [...mediaUrls];
}
