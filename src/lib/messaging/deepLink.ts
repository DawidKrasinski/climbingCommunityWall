/**
 * Message conversation deep links (`/messages/{uuid}`).
 *
 * @see docs/messaging.md
 */

const MESSAGE_PATH = /^\/messages\/([0-9a-f-]{36})$/i;

export function messageConversationPath(conversationId: string): string {
  return `/messages/${conversationId}`;
}

export function parseMessagePath(link: string): string | null {
  const match = link.match(MESSAGE_PATH);
  return match ? match[1] : null;
}
