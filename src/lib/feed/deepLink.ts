/**
 * Feed item URL paths for notifications and deep links.
 *
 * @see docs/feed.md
 */

import type { FeedTargetKind } from './searchFeed';

const FEED_ITEM_PATH = /^\/feed\/(post|session|training|event)\/([0-9a-f-]{36})$/i;

/** Build route path for a feed detail screen: `/feed/{kind}/{id}`. */
export function feedItemPath(kind: FeedTargetKind, id: string): string {
  return `/feed/${kind}/${id}`;
}

/** Parse `/feed/post|session|training|event/{uuid}`; returns null if invalid. */
export function parseFeedItemPath(
  link: string,
): { kind: FeedTargetKind; id: string } | null {
  const match = link.match(FEED_ITEM_PATH);
  if (!match) return null;
  return { kind: match[1] as FeedTargetKind, id: match[2] };
}
