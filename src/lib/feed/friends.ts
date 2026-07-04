export function friendIdSet(ids: string[]): Set<string> {
  return new Set(ids);
}

export function filterFriendsFeed<T extends { authorId: string | null }>(
  items: T[],
  friendIds: Set<string>,
): T[] {
  return items.filter((item) => item.authorId != null && friendIds.has(item.authorId));
}
