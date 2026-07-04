import { describe, expect, it } from 'vitest';
import {
  feedNotificationLines,
  isFeedEngagementNotification,
  notificationClickPath,
} from './feedNotification';

const POST_ID = '11111111-1111-1111-1111-111111111111';

const t = (key: string, opts?: Record<string, string>) => {
  const title = opts?.title ?? '';
  const map: Record<string, string> = {
    'notifications.feed.helpful': `marked your post${title} as helpful`,
    'notifications.feed.comment': `commented on your post${title}`,
  };
  return map[key] ?? key;
};

describe('isFeedEngagementNotification', () => {
  it('is true for reaction/comment with feed deep links', () => {
    expect(isFeedEngagementNotification('reaction', `/feed/post/${POST_ID}`)).toBe(true);
    expect(isFeedEngagementNotification('comment', `/feed/session/${POST_ID}`)).toBe(true);
  });

  it('is false for messages and generic feed links', () => {
    expect(isFeedEngagementNotification('message', `/messages/${POST_ID}`)).toBe(false);
    expect(isFeedEngagementNotification('reaction', '/feed')).toBe(false);
  });
});

describe('feedNotificationLines', () => {
  it('embeds post title after "post" in the action line', () => {
    const lines = feedNotificationLines(
      {
        type: 'reaction',
        link: `/feed/post/${POST_ID}`,
        target_label: 'Weekend at Jura',
        actor: { name: 'Anna' },
        body: 'marked your post as helpful',
      },
      t,
    );

    expect(lines.actorName).toBe('Anna');
    expect(lines.actionText).toBe('marked your post Weekend at Jura as helpful');
  });

  it('omits title when target_label is missing', () => {
    const lines = feedNotificationLines(
      {
        type: 'comment',
        link: `/feed/post/${POST_ID}`,
        target_label: null,
        actor: { name: 'Anna' },
        body: 'commented on your post',
      },
      t,
    );

    expect(lines.actionText).toBe('commented on your post');
  });

  it('keeps generic layout for non-feed notifications', () => {
    const lines = feedNotificationLines(
      {
        type: 'message',
        link: `/messages/${POST_ID}`,
        target_label: null,
        actor: { name: 'Piotr' },
        body: 'sent you a message',
      },
      t,
    );

    expect(lines.actorName).toBe('Piotr');
    expect(lines.actionText).toBe('sent you a message');
  });

  it('localizes review notifications', () => {
    const tReview = (key: string) =>
      key === 'notifications.review.received' ? 'left you a review' : key;

    const lines = feedNotificationLines(
      {
        type: 'review',
        link: '/profile/user-1?tab=reviews',
        target_label: null,
        actor: { name: 'Anna' },
        body: 'left you a review',
      },
      tReview,
    );

    expect(lines.actorName).toBe('Anna');
    expect(lines.actionText).toBe('left you a review');
  });
});

describe('notificationClickPath', () => {
  it('returns feed item path for engagement alerts', () => {
    expect(
      notificationClickPath({
        type: 'reaction',
        link: `/feed/post/${POST_ID}`,
      }),
    ).toBe(`/feed/post/${POST_ID}`);
  });

  it('does not send engagement alerts to generic /feed', () => {
    expect(
      notificationClickPath({
        type: 'reaction',
        link: '/feed',
      }),
    ).toBeNull();
  });

  it('keeps message deep links', () => {
    expect(
      notificationClickPath({
        type: 'message',
        link: `/messages/${POST_ID}`,
      }),
    ).toBe(`/messages/${POST_ID}`);
  });
});
