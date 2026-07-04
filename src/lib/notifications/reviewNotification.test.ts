import { describe, expect, it } from 'vitest';
import {
  isReviewNotification,
  reviewNotificationLines,
  reviewProfileLink,
} from './reviewNotification';

const t = (key: string) => {
  const map: Record<string, string> = {
    'notifications.review.received': 'left you a review',
  };
  return map[key] ?? key;
};

describe('isReviewNotification', () => {
  it('matches review type only', () => {
    expect(isReviewNotification('review')).toBe(true);
    expect(isReviewNotification('message')).toBe(false);
  });
});

describe('reviewProfileLink', () => {
  it('opens the reviewee profile on the reviews tab', () => {
    expect(reviewProfileLink('user-1')).toBe('/profile/user-1?tab=reviews');
  });
});

describe('reviewNotificationLines', () => {
  it('shows actor name and localized action text', () => {
    expect(
      reviewNotificationLines(
        { type: 'review', actor: { name: 'Anna' }, body: 'left you a review' },
        t,
      ),
    ).toEqual({
      actorName: 'Anna',
      actionText: 'left you a review',
    });
  });

  it('returns null actor when missing', () => {
    expect(
      reviewNotificationLines({ type: 'review', actor: null, body: null }, t).actorName,
    ).toBeNull();
  });
});
