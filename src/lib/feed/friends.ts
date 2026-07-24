/**
 * Feed search, sort, friends filter, and deep-link helpers.
 *
 * @see docs/feed.md
 */

/** O(1) lookup set for friend author ids on the feed friends tab. */
export function friendIdSet(ids: string[]): Set<string> {
  return new Set(ids);
}

/** Keep only feed rows authored by someone in `friendIds`. */
export function filterFriendsFeed<T extends { authorId: string | null }>(
  items: T[],
  friendIds: Set<string>,
): T[] {
  return items.filter((item) => item.authorId != null && friendIds.has(item.authorId));
}
