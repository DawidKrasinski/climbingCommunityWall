/**
 * Profile timeline merge — social posts, authored routes, partner requests.
 */

import type { PartnerRequest, Route } from '@/lib/supabase/database.types';
import type { SocialFeedItem } from '@/features/feed/socialQueries';

export type ProfileActivityItem =
  | { key: string; created_at: string; kind: 'social'; item: SocialFeedItem }
  | { key: string; created_at: string; kind: 'route'; route: Route }
  | { key: string; created_at: string; kind: 'partner_request'; request: PartnerRequest };

export interface ProfileActivityInput {
  social: SocialFeedItem[];
  routes: Route[];
  partnerRequests: PartnerRequest[];
}

/** Merge user-authored content into one timeline. */
export function mergeProfileActivity(input: ProfileActivityInput): ProfileActivityItem[] {
  const items: ProfileActivityItem[] = [
    ...input.social.map((item) => ({
      key: `social-${item.kind}-${item.id}`,
      created_at: item.created_at,
      kind: 'social' as const,
      item,
    })),
    ...input.routes.map((route) => ({
      key: `route-${route.id}`,
      created_at: route.created_at,
      kind: 'route' as const,
      route,
    })),
    ...input.partnerRequests.map((request) => ({
      key: `partner_request-${request.id}`,
      created_at: request.created_at,
      kind: 'partner_request' as const,
      request,
    })),
  ];

  return items.sort((a, b) => b.created_at.localeCompare(a.created_at));
}
