/**
 * Map social feed items to searchable/sortable shape for {@link FeedScreen}.
 *
 * @see docs/feed.md
 */

import type { SocialFeedItem } from './socialQueries';
import type { FeedSearchable, FeedTargetKind } from '@/lib/feed/searchFeed';

export interface FeedEngagement {
  helpfulCount: number;
  commentCount: number;
  userHelpful: boolean;
}

/** Stable engagement map key: `{kind}:{id}`. */
export function feedEngagementKey(kind: FeedTargetKind, id: string): string {
  return `${kind}:${id}`;
}

export function toFeedSearchable(
  item: SocialFeedItem,
  engagement: FeedEngagement,
): FeedSearchable {
  const author = item.data.author;
  const authorId = author?.id ?? null;

  if (item.kind === 'post') {
    return {
      kind: item.kind,
      id: item.id,
      created_at: item.created_at,
      authorName: author?.name ?? '',
      authorId,
      text: item.data.content ?? '',
      subtitle: item.data.location_text,
      helpfulCount: engagement.helpfulCount,
    };
  }

  if (item.kind === 'session') {
    const s = item.data;
    return {
      kind: item.kind,
      id: item.id,
      created_at: item.created_at,
      authorName: author?.name ?? '',
      authorId,
      text: s.notes ?? s.title ?? '',
      subtitle: s.location_text,
      helpfulCount: engagement.helpfulCount,
    };
  }

  if (item.kind === 'training') {
    const tr = item.data;
    return {
      kind: item.kind,
      id: item.id,
      created_at: item.created_at,
      authorName: author?.name ?? '',
      authorId,
      text: tr.description ?? tr.title ?? '',
      subtitle: tr.title,
      helpfulCount: engagement.helpfulCount,
    };
  }

  const e = item.data;
  return {
    kind: item.kind,
    id: item.id,
    created_at: item.created_at,
    authorName: author?.name ?? '',
    authorId,
    text: e.description ?? e.title ?? '',
    subtitle: e.location_text,
    helpfulCount: engagement.helpfulCount,
  };
}

export const EMPTY_ENGAGEMENT: FeedEngagement = {
  helpfulCount: 0,
  commentCount: 0,
  userHelpful: false,
};
