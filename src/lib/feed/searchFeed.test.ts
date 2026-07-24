import { describe, expect, it } from 'vitest';
import { filterFriendsFeed, friendIdSet } from './friends';
import { filterFeedItems, sortFeedItems, type FeedSearchable } from './searchFeed';

function item(
  overrides: Partial<FeedSearchable> & { id: string },
): FeedSearchable {
  return {
    kind: 'post',
    created_at: '2026-01-01T00:00:00Z',
    authorName: 'Anna',
    text: 'Weekend na Jurze',
    subtitle: 'Kraków',
    helpfulCount: 0,
    authorId: 'a1',
    ...overrides,
  };
}

describe('filterFeedItems', () => {
  const items = [
    item({ id: '1', authorName: 'Anna Kowalska', text: 'Jura trip' }),
    item({ id: '2', authorName: 'Piotr', text: 'Hangboard session', subtitle: 'Warszawa' }),
  ];

  it('returns all items when query is empty', () => {
    expect(filterFeedItems(items, '')).toHaveLength(2);
  });

  it('handles null searchable text', () => {
    const rows = [item({ id: '1', text: null as unknown as string, authorName: 'Anna' })];
    expect(() => filterFeedItems(rows, 'anna')).not.toThrow();
    expect(filterFeedItems(rows, 'anna').map((r) => r.id)).toEqual(['1']);
  });

  it('matches author, text, and subtitle', () => {
    expect(filterFeedItems(items, 'anna').map((i) => i.id)).toEqual(['1']);
    expect(filterFeedItems(items, 'hangboard').map((i) => i.id)).toEqual(['2']);
    expect(filterFeedItems(items, 'warszawa').map((i) => i.id)).toEqual(['2']);
  });
});

describe('sortFeedItems', () => {
  const items = [
    item({ id: '1', created_at: '2026-01-03T00:00:00Z', helpfulCount: 2 }),
    item({ id: '2', created_at: '2026-01-02T00:00:00Z', helpfulCount: 5 }),
    item({ id: '3', created_at: '2026-01-01T00:00:00Z', helpfulCount: 1 }),
  ];

  it('sorts by date when not searching', () => {
    expect(sortFeedItems(items, '').map((i) => i.id)).toEqual(['1', '2', '3']);
  });

  it('sorts by helpful count first when searching', () => {
    const all = [
      item({ id: '1', text: 'climb A', helpfulCount: 2, created_at: '2026-01-03T00:00:00Z' }),
      item({ id: '2', text: 'climb B', helpfulCount: 5, created_at: '2026-01-02T00:00:00Z' }),
      item({ id: '3', text: 'climb C', helpfulCount: 1, created_at: '2026-01-01T00:00:00Z' }),
    ];
    expect(sortFeedItems(all, 'climb').map((i) => i.id)).toEqual(['2', '1', '3']);
  });
});

describe('filterFriendsFeed', () => {
  const friends = friendIdSet(['f1', 'f2']);

  it('keeps only items from friends', () => {
    const rows = [
      item({ id: '1', authorId: 'f1' }),
      item({ id: '2', authorId: 'x' }),
      item({ id: '3', authorId: 'f2' }),
    ];
    expect(filterFriendsFeed(rows, friends).map((r) => r.id)).toEqual(['1', '3']);
  });
});

describe('friendIdSet', () => {
  it('deduplicates ids', () => {
    expect(friendIdSet(['a', 'a', 'b']).size).toBe(2);
  });
});
