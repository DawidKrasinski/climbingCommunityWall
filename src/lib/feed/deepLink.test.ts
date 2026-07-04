import { describe, expect, it } from 'vitest';
import { feedItemPath, parseFeedItemPath } from './deepLink';

describe('feedItemPath', () => {
  it('builds a deep link to a feed item', () => {
    const id = '11111111-1111-1111-1111-111111111111';
    expect(feedItemPath('post', id)).toBe(`/feed/post/${id}`);
  });
});

describe('parseFeedItemPath', () => {
  it('parses feed item links', () => {
    const id = '11111111-1111-1111-1111-111111111111';
    expect(parseFeedItemPath(`/feed/session/${id}`)).toEqual({ kind: 'session', id });
  });

  it('returns null for generic feed links', () => {
    expect(parseFeedItemPath('/feed')).toBeNull();
    expect(parseFeedItemPath('/notifications')).toBeNull();
  });
});
