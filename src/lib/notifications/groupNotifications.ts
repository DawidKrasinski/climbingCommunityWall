/**
 * Adjacent notification grouping for reaction/comment/message bursts.
 *
 * @see docs/notifications.md
 */

import { feedNotificationLines, notificationClickPath } from './feedNotification';

export const GROUPABLE_NOTIFICATION_TYPES = ['reaction', 'comment', 'message'] as const;

export type GroupableNotificationType = (typeof GROUPABLE_NOTIFICATION_TYPES)[number];

export interface NotificationRow {
  id: string;
  type: string;
  link: string | null;
  target_label: string | null;
  read: boolean;
  created_at: string;
  actor_id: string | null;
  actor: { name: string } | null;
  body?: string | null;
}

export type NotificationListItem =
  | { kind: 'single'; notification: NotificationRow }
  | {
      kind: 'group';
      type: GroupableNotificationType;
      link: string | null;
      target_label: string | null;
      created_at: string;
      notifications: NotificationRow[];
      hasUnread: boolean;
    };

export function isGroupableType(type: string): type is GroupableNotificationType {
  return GROUPABLE_NOTIFICATION_TYPES.includes(type as GroupableNotificationType);
}

function groupKey(type: string, link: string | null): string | null {
  if (!isGroupableType(type) || !link) return null;
  return `${type}:${link}`;
}

/** Merge consecutive notifications with the same type + link into one group row. */
export function groupAdjacentNotifications(
  notifications: readonly NotificationRow[],
): NotificationListItem[] {
  const result: NotificationListItem[] = [];

  for (const notification of notifications) {
    const key = groupKey(notification.type, notification.link);
    const last = result[result.length - 1];

    if (
      key &&
      last?.kind === 'group' &&
      groupKey(last.type, last.link) === key
    ) {
      last.notifications.push(notification);
      if (!notification.read) last.hasUnread = true;
      continue;
    }

    if (key) {
      result.push({
        kind: 'group',
        type: notification.type as GroupableNotificationType,
        link: notification.link,
        target_label: notification.target_label,
        created_at: notification.created_at,
        notifications: [notification],
        hasUnread: !notification.read,
      });
      continue;
    }

    result.push({ kind: 'single', notification });
  }

  return result;
}

export function formatActorList(
  names: readonly string[],
  t: (key: string, opts?: Record<string, string | number>) => string,
): string {
  const unique = [...new Set(names.filter(Boolean))];
  if (unique.length === 0) return '';
  if (unique.length === 1) return unique[0];
  if (unique.length === 2) {
    return t('notifications.group.actorsTwo', { first: unique[0], second: unique[1] });
  }
  const othersCount = unique.length - 2;
  return t(
    othersCount === 1 ? 'notifications.group.actorsOther' : 'notifications.group.actorsOthers',
    {
      first: unique[0],
      second: unique[1],
      others: othersCount,
    },
  );
}

function feedTitlePart(targetLabel: string | null): string {
  const title = targetLabel?.trim();
  return title ? ` ${title}` : '';
}

export interface GroupedNotificationLines {
  actorName: string | null;
  actionText: string | null;
}

export function groupedNotificationLines(
  group: Extract<NotificationListItem, { kind: 'group' }>,
  t: (key: string, opts?: Record<string, string | number>) => string,
): GroupedNotificationLines {
  const actors = group.notifications
    .map((n) => n.actor?.name)
    .filter((name): name is string => Boolean(name));

  if (group.type === 'message') {
    const actorName = actors[0] ?? null;
    const count = group.notifications.length;
    return {
      actorName,
      actionText:
        count === 1
          ? t('notifications.group.messageOne')
          : t('notifications.group.messagesCount', { count }),
    };
  }

  const title = feedTitlePart(group.target_label ?? group.notifications[0]?.target_label ?? null);
  const actionKey =
    group.type === 'reaction'
      ? 'notifications.feed.helpful'
      : group.type === 'comment'
        ? 'notifications.feed.comment'
        : null;

  return {
    actorName: formatActorList(actors, t) || null,
    actionText: actionKey ? t(actionKey, { title }) : null,
  };
}

export function notificationItemLines(
  item: NotificationListItem,
  t: (key: string, opts?: Record<string, string | number>) => string,
): GroupedNotificationLines {
  if (item.kind === 'group') {
    return groupedNotificationLines(item, t);
  }

  return feedNotificationLines(item.notification, t);
}

export function notificationItemClickPath(item: NotificationListItem): string | null {
  if (item.kind === 'group') {
    if (!item.link) return null;
    if (item.type === 'reaction' || item.type === 'comment') {
      return notificationClickPath({ type: item.type, link: item.link });
    }
    return item.link;
  }

  return notificationClickPath(item.notification);
}

export function notificationItemIds(item: NotificationListItem): string[] {
  if (item.kind === 'group') {
    return item.notifications.map((n) => n.id);
  }
  return [item.notification.id];
}

export function notificationItemHasUnread(item: NotificationListItem): boolean {
  if (item.kind === 'group') return item.hasUnread;
  return !item.notification.read;
}

export function notificationItemCreatedAt(item: NotificationListItem): string {
  return item.kind === 'group' ? item.created_at : item.notification.created_at;
}

export function notificationItemType(item: NotificationListItem): string {
  return item.kind === 'group' ? item.type : item.notification.type;
}
