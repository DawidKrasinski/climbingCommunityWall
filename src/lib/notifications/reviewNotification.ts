export const REVIEW_NOTIFICATION_TYPE = 'review' as const;

export function isReviewNotification(type: string): boolean {
  return type === REVIEW_NOTIFICATION_TYPE;
}

export function reviewProfileLink(revieweeId: string): string {
  return `/profile/${revieweeId}?tab=reviews`;
}

export interface ReviewNotificationInput {
  type: string;
  actor: { name: string } | null;
  body: string | null;
}

export function reviewNotificationLines(
  notification: ReviewNotificationInput,
  t: (key: string) => string,
): { actorName: string | null; actionText: string | null } {
  if (!isReviewNotification(notification.type)) {
    return {
      actorName: notification.actor?.name ?? null,
      actionText: notification.body,
    };
  }

  return {
    actorName: notification.actor?.name ?? null,
    actionText: t('notifications.review.received'),
  };
}
