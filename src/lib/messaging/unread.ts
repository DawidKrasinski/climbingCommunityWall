/**
 * Unread conversation detection from read cursors and inbound messages.
 *
 * @see docs/messaging.md
 */

export interface ReadCursor {
  conversationId: string;
  lastReadAt: string | null;
}

export interface InboundMessage {
  conversationId: string;
  senderId: string;
  createdAt: string;
}

/** True when the conversation has inbound messages newer than the read cursor. */
export function isConversationUnread(
  userId: string,
  lastReadAt: string | null,
  inboundMessages: InboundMessage[],
): boolean {
  return inboundMessages.some(
    (m) => m.senderId !== userId && (!lastReadAt || m.createdAt > lastReadAt),
  );
}

export function unreadConversationIds(
  userId: string,
  cursors: ReadCursor[],
  messagesByConversation: Map<string, InboundMessage[]>,
): Set<string> {
  const unread = new Set<string>();
  for (const { conversationId, lastReadAt } of cursors) {
    const messages = messagesByConversation.get(conversationId) ?? [];
    if (isConversationUnread(userId, lastReadAt, messages)) {
      unread.add(conversationId);
    }
  }
  return unread;
}

/** Newest unread conversations first (by latest inbound unread message). */
export function sortUnreadConversationIds(
  userId: string,
  cursors: ReadCursor[],
  messagesByConversation: Map<string, InboundMessage[]>,
): string[] {
  const scored: { id: string; latest: string }[] = [];

  for (const { conversationId, lastReadAt } of cursors) {
    const messages = messagesByConversation.get(conversationId) ?? [];
    const unreadInbound = messages.filter(
      (m) => m.senderId !== userId && (!lastReadAt || m.createdAt > lastReadAt),
    );
    if (unreadInbound.length === 0) continue;
    const latest = unreadInbound.reduce((a, b) => (a.createdAt > b.createdAt ? a : b));
    scored.push({ id: conversationId, latest: latest.createdAt });
  }

  scored.sort((a, b) => b.latest.localeCompare(a.latest));
  return scored.map((s) => s.id);
}

/** In direct chats, one unread conversation = one person with unread messages. */
export function countUnreadSenders(unreadConversationIds: Set<string>): number {
  return unreadConversationIds.size;
}
