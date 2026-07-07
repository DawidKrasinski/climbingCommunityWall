import { useParams } from 'react-router';
import { ChatView } from './ChatView';

/** Full-screen chat route (used on mobile). */
export function ChatScreen() {
  const { id } = useParams();
  if (!id) return null;
  return <ChatView conversationId={id} variant="full" />;
}
