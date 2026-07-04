import { describe, expect, it } from 'vitest';
import {
  countUnreadSenders,
  isConversationUnread,
  sortUnreadConversationIds,
  unreadConversationIds,
  type InboundMessage,
  type ReadCursor,
} from './unread';

const ME = 'me';

function msg(
  conversationId: string,
  senderId: string,
  createdAt: string,
): InboundMessage {
  return { conversationId, senderId, createdAt };
}

describe('isConversationUnread', () => {
  it('is false when there are no inbound messages', () => {
    expect(isConversationUnread(ME, null, [])).toBe(false);
  });

  it('is false when only own messages exist', () => {
    expect(isConversationUnread(ME, null, [msg('c1', ME, '2026-01-02T00:00:00Z')])).toBe(false);
  });

  it('is true when inbound messages exist and never read', () => {
    expect(
      isConversationUnread(ME, null, [msg('c1', 'other', '2026-01-02T00:00:00Z')]),
    ).toBe(true);
  });

  it('is true when a message is newer than last_read_at', () => {
    expect(
      isConversationUnread(ME, '2026-01-02T00:00:00Z', [
        msg('c1', 'other', '2026-01-01T00:00:00Z'),
        msg('c1', 'other', '2026-01-03T00:00:00Z'),
      ]),
    ).toBe(true);
  });

  it('is false when all inbound messages are at or before last_read_at', () => {
    expect(
      isConversationUnread(ME, '2026-01-03T00:00:00Z', [
        msg('c1', 'other', '2026-01-01T00:00:00Z'),
        msg('c1', 'other', '2026-01-02T00:00:00Z'),
      ]),
    ).toBe(false);
  });
});

describe('unreadConversationIds', () => {
  const cursors: ReadCursor[] = [
    { conversationId: 'c1', lastReadAt: '2026-01-03T00:00:00Z' },
    { conversationId: 'c2', lastReadAt: null },
    { conversationId: 'c3', lastReadAt: null },
  ];

  const messages = new Map<string, InboundMessage[]>([
    ['c1', [msg('c1', 'a', '2026-01-02T00:00:00Z')]],
    ['c2', [msg('c2', 'b', '2026-01-04T00:00:00Z')]],
    ['c3', [msg('c3', ME, '2026-01-04T00:00:00Z')]],
  ]);

  it('returns only conversations with unread inbound messages', () => {
    expect(unreadConversationIds(ME, cursors, messages)).toEqual(new Set(['c2']));
  });
});

describe('sortUnreadConversationIds', () => {
  const cursors: ReadCursor[] = [
    { conversationId: 'old', lastReadAt: null },
    { conversationId: 'new', lastReadAt: null },
    { conversationId: 'read', lastReadAt: '2026-01-05T00:00:00Z' },
  ];

  const messages = new Map<string, InboundMessage[]>([
    ['old', [msg('old', 'other', '2026-01-01T00:00:00Z')]],
    ['new', [msg('new', 'other', '2026-01-04T00:00:00Z')]],
    [
      'read',
      [
        msg('read', 'other', '2026-01-01T00:00:00Z'),
        msg('read', 'other', '2026-01-02T00:00:00Z'),
      ],
    ],
  ]);

  it('returns unread conversations newest first', () => {
    expect(sortUnreadConversationIds(ME, cursors, messages)).toEqual(['new', 'old']);
  });
});

describe('sortUnreadConversationIds', () => {
  const cursors: ReadCursor[] = [
    { conversationId: 'old', lastReadAt: null },
    { conversationId: 'new', lastReadAt: null },
    { conversationId: 'read', lastReadAt: '2026-01-05T00:00:00Z' },
  ];

  const messages = new Map<string, InboundMessage[]>([
    ['old', [msg('old', 'other', '2026-01-01T00:00:00Z')]],
    ['new', [msg('new', 'other', '2026-01-04T00:00:00Z')]],
    [
      'read',
      [
        msg('read', 'other', '2026-01-01T00:00:00Z'),
        msg('read', 'other', '2026-01-02T00:00:00Z'),
      ],
    ],
  ]);

  it('returns unread conversations newest first', () => {
    expect(sortUnreadConversationIds(ME, cursors, messages)).toEqual(['new', 'old']);
  });
});

describe('countUnreadSenders', () => {
  it('counts unique conversations (one per person in DMs)', () => {
    expect(countUnreadSenders(new Set(['c1', 'c2']))).toBe(2);
    expect(countUnreadSenders(new Set())).toBe(0);
  });
});
