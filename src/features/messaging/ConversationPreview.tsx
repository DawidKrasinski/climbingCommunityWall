import { truncateMessagePreview } from '@/lib/messaging/messagePreview';

interface ConversationPreviewProps {
  body: string;
  senderId: string;
  userId: string | null;
  unread: boolean;
  youLabel: string;
  maxChars?: number;
}

export function ConversationPreview({
  body,
  senderId,
  userId,
  unread,
  youLabel,
  maxChars = 48,
}: ConversationPreviewProps) {
  const mine = senderId === userId;
  const prefix = mine ? `${youLabel}: ` : '';
  const preview = truncateMessagePreview(body, maxChars);
  const bold = unread && !mine;

  return (
    <p
      className={`text-xs truncate ${
        bold ? 'font-semibold text-foreground' : 'text-muted-foreground font-normal'
      }`}
    >
      {prefix}
      {preview}
    </p>
  );
}
