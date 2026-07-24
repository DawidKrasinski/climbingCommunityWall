import { describe, expect, it } from 'vitest';
import {
  formatActorList,
  groupAdjacentNotifications,
  groupedNotificationLines,
  type NotificationRow,
} from './groupNotifications';

const POST_LINK = '/feed/post/11111111-1111-1111-1111-111111111111';
const MSG_LINK = '/messages/22222222-2222-2222-2222-222222222222';

function row(
  partial: Partial<NotificationRow> & Pick<NotificationRow, 'id' | 'type'>,
): NotificationRow {
  return {
    link: null,
    target_label: null,
    read: false,
    created_at: '2026-07-04T10:00:00.000Z',
    actor_id: null,
    actor: null,
    ...partial,
  };
}

const t = (key: string, opts?: Record<string, string | number>) => {
  const vars = opts ?? {};
  const map: Record<string, string> = {
    'notifications.group.actorsTwo': `${vars.first} and ${vars.second}`,
    'notifications.group.actorsOther': `${vars.first}, ${vars.second} and ${vars.others} other`,
    'notifications.group.actorsOthers': `${vars.first}, ${vars.second} and ${vars.others} others`,
    'notifications.group.messagesCount': `sent you ${vars.count} messages`,
    'notifications.feed.helpful': `marked your post${vars.title ?? ''} as helpful`,
    'notifications.feed.comment': `commented on your post${vars.title ?? ''}`,
  };
  return map[key] ?? key;
};

describe('groupAdjacentNotifications', () => {
  it('merges consecutive reactions on the same post', () => {
    const items = groupAdjacentNotifications([
      row({ id: '1', type: 'reaction', link: POST_LINK, actor: { name: 'Anna' }, actor_id: 'a' }),
      row({
        id: '2',
        type: 'reaction',
        link: POST_LINK,
        actor: { name: 'Piotr' },
        actor_id: 'b',
        created_at: '2026-07-04T09:00:00.000Z',
      }),
    ]);

    expect(items).toHaveLength(1);
    expect(items[0].kind).toBe('group');
    if (items[0].kind === 'group') {
      expect(items[0].notifications).toHaveLength(2);
    }
  });

  it('does not merge different alert types on the same post', () => {
    const items = groupAdjacentNotifications([
      row({ id: '1', type: 'reaction', link: POST_LINK, actor: { name: 'Anna' } }),
      row({ id: '2', type: 'comment', link: POST_LINK, actor: { name: 'Piotr' } }),
    ]);

    expect(items).toHaveLength(2);
  });

  it('merges consecutive messages in the same conversation', () => {
    const items = groupAdjacentNotifications([
      row({ id: '1', type: 'message', link: MSG_LINK, actor: { name: 'Anna' }, actor_id: 'a' }),
      row({
        id: '2',
        type: 'message',
        link: MSG_LINK,
        actor: { name: 'Anna' },
        actor_id: 'a',
        created_at: '2026-07-04T09:00:00.000Z',
      }),
    ]);

    expect(items).toHaveLength(1);
    if (items[0].kind === 'group') {
      expect(items[0].notifications).toHaveLength(2);
    }
  });
});

describe('formatActorList', () => {
  it('formats two actors', () => {
    expect(formatActorList(['Anna', 'Piotr'], t)).toBe('Anna and Piotr');
  });

  it('formats three or more actors with others count', () => {
    expect(formatActorList(['Anna', 'Piotr', 'Kasia', 'Marek'], t)).toBe(
      'Anna, Piotr and 2 others',
    );
  });
});

describe('groupedNotificationLines', () => {
  it('shows aggregated helpful actors for the same post', () => {
    const group = groupAdjacentNotifications([
      row({
        id: '1',
        type: 'reaction',
        link: POST_LINK,
        target_label: 'Weekend at Jura',
        actor: { name: 'Anna' },
      }),
      row({
        id: '2',
        type: 'reaction',
        link: POST_LINK,
        target_label: 'Weekend at Jura',
        actor: { name: 'Piotr' },
        created_at: '2026-07-04T09:00:00.000Z',
      }),
      row({
        id: '3',
        type: 'reaction',
        link: POST_LINK,
        target_label: 'Weekend at Jura',
        actor: { name: 'Kasia' },
        created_at: '2026-07-04T08:00:00.000Z',
      }),
    ])[0];

    expect(group.kind).toBe('group');
    if (group.kind !== 'group') return;

    const lines = groupedNotificationLines(group, t);
    expect(lines.actorName).toBe('Anna, Piotr and 1 other');
    expect(lines.actionText).toBe('marked your post Weekend at Jura as helpful');
  });

  it('shows message count for grouped conversation alerts', () => {
    const group = groupAdjacentNotifications([
      row({ id: '1', type: 'message', link: MSG_LINK, actor: { name: 'Anna' } }),
      row({
        id: '2',
        type: 'message',
        link: MSG_LINK,
        actor: { name: 'Anna' },
        created_at: '2026-07-04T09:00:00.000Z',
      }),
    ])[0];

    expect(group.kind).toBe('group');
    if (group.kind !== 'group') return;

    const lines = groupedNotificationLines(group, t);
    expect(lines.actorName).toBe('Anna');
    expect(lines.actionText).toBe('sent you 2 messages');
  });
});
