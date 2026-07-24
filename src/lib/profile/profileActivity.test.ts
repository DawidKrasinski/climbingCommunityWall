import { describe, expect, it } from 'vitest';
import { mergeProfileActivity } from './profileActivity';

describe('mergeProfileActivity', () => {
  it('sorts mixed activity newest first', () => {
    const items = mergeProfileActivity({
      social: [
        {
          kind: 'post',
          id: 'p1',
          created_at: '2026-01-01T00:00:00Z',
          data: {} as never,
        },
      ],
      routes: [
        {
          id: 'r1',
          created_at: '2026-01-03T00:00:00Z',
        } as never,
      ],
      partnerRequests: [
        {
          id: 'req1',
          created_at: '2026-01-02T00:00:00Z',
        } as never,
      ],
    });

    expect(items.map((i) => i.key)).toEqual(['route-r1', 'partner_request-req1', 'social-post-p1']);
  });

  it('returns empty list when user has no activity', () => {
    expect(
      mergeProfileActivity({
        social: [],
        routes: [],
        partnerRequests: [],
      }),
    ).toEqual([]);
  });
});
