/**
 * Feed list search and sort — client-side filter over merged social items.
 *
 * @see docs/feed.md
 */

export type FeedTargetKind = 'post' | 'session' | 'training' | 'event';

export interface FeedSearchable {
  kind: FeedTargetKind;
  id: string;
  created_at: string;
  authorName: string;
  authorId: string | null;
  text: string;
  subtitle?: string | null;
  helpfulCount: number;
}

function normalizeText(value: string | null | undefined): string {
  return (value ?? '').toLowerCase();
}

function matchesQuery(item: FeedSearchable, query: string): boolean {
  return (
    normalizeText(item.text).includes(query) ||
    normalizeText(item.authorName).includes(query) ||
    normalizeText(item.subtitle).includes(query)
  );
}

/** Case-insensitive substring match on text, author name, and subtitle. */
export function filterFeedItems<T extends FeedSearchable>(items: T[], query: string): T[] {
  const q = query.trim().toLowerCase();
  if (!q) return items;
  return items.filter((item) => matchesQuery(item, q));
}

/** When searching, rank by helpful count; otherwise newest first. */
export function sortFeedItems<T extends FeedSearchable>(items: T[], query: string): T[] {
  const filtered = filterFeedItems(items, query);
  const searching = query.trim().length > 0;
  return [...filtered].sort((a, b) => {
    if (searching && b.helpfulCount !== a.helpfulCount) {
      return b.helpfulCount - a.helpfulCount;
    }
    return (b.created_at ?? '').localeCompare(a.created_at ?? '');
  });
}
