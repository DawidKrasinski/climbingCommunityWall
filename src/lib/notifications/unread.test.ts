import { describe, expect, it } from 'vitest';
import { countUnreadNotifications } from './unread';

describe('countUnreadNotifications', () => {
  it('counts unread rows', () => {
    expect(
      countUnreadNotifications([
        { read: false },
        { read: true },
        { read: false },
      ]),
    ).toBe(2);
  });

  it('returns 0 for empty list', () => {
    expect(countUnreadNotifications([])).toBe(0);
  });
});
