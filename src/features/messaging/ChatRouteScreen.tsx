import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useIsDesktop } from '@/lib/useIsDesktop';
import { ChatView } from './ChatView';
import { useChatPopups } from './ChatPopupContext';

/** Mobile: full-screen chat. Desktop: open floating popup and leave the route. */
export function ChatRouteScreen() {
  const { id } = useParams();
  const isDesktop = useIsDesktop();
  const navigate = useNavigate();
  const { openConversation } = useChatPopups();

  useEffect(() => {
    if (!id || !isDesktop) return;
    openConversation(id);
    navigate('/feed', { replace: true });
  }, [id, isDesktop, openConversation, navigate]);

  if (!id || isDesktop) return null;
  return <ChatView conversationId={id} variant="full" />;
}
