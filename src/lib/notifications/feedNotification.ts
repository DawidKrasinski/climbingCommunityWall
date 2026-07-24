/**
 * Notification list formatting, grouping, and safe navigation paths.
 *
 * @see docs/notifications.md
 */

import { parseFeedItemPath } from '@/lib/feed/deepLink';
import { isReviewNotification, reviewNotificationLines } from './reviewNotification';

export const FEED_ENGAGEMENT_TYPES = ['reaction', 'comment'] as const;

export type FeedEngagementNotificationType = (typeof FEED_ENGAGEMENT_TYPES)[number];

export function isFeedEngagementNotification(
  type: string,
  link: string | null,
): boolean {
  if (!link || !FEED_ENGAGEMENT_TYPES.includes(type as FeedEngagementNotificationType)) {
    return false;
  }
  return parseFeedItemPath(link) !== null;
}

export interface FeedNotificationInput {
  type: string;
  link: string | null;
  target_label: string | null;
  actor: { name: string } | null;
  body: string | null;
}

export interface FeedNotificationLines {
  actorName: string | null;
  actionText: string | null;
}

function feedEngagementTitlePart(targetLabel: string | null): string {
  const title = targetLabel?.trim();
  return title ? ` ${title}` : '';
}

export function feedNotificationLines(
  notification: FeedNotificationInput,
  t: (key: string, opts?: Record<string, string>) => string,
): FeedNotificationLines {
  if (isReviewNotification(notification.type)) {
    return reviewNotificationLines(notification, t);
  }

  if (!isFeedEngagementNotification(notification.type, notification.link)) {
    return {
      actorName: notification.actor?.name ?? null,
      actionText: notification.body,
    };
  }

  const title = feedEngagementTitlePart(notification.target_label);
  const actionKey =
    notification.type === 'reaction'
      ? 'notifications.feed.helpful'
      : notification.type === 'comment'
        ? 'notifications.feed.comment'
        : null;

  return {
    actorName: notification.actor?.name ?? null,
    actionText: actionKey ? t(actionKey, { title }) : notification.body,
  };
}

/** Path to open on notification click; null when there is no safe destination. */
export function notificationClickPath(notification: {
  type: string;
  link: string | null;
}): string | null {
  if (!notification.link) return null;

  if (parseFeedItemPath(notification.link)) {
    return notification.link;
  }

  if (FEED_ENGAGEMENT_TYPES.includes(notification.type as FeedEngagementNotificationType)) {
    return null;
  }

  return notification.link;
}
