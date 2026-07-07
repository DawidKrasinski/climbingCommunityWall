import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { useIsDesktop } from '@/lib/useIsDesktop';
import { openPopup, closePopup } from './popups';

interface ChatPopupContextValue {
  /** Open a conversation: floating popup on desktop, full route on mobile. */
  openConversation: (conversationId: string) => void;
  closeConversation: (conversationId: string) => void;
  popups: string[];
}

const ChatPopupContext = createContext<ChatPopupContextValue | undefined>(undefined);

export function ChatPopupProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const isDesktop = useIsDesktop();
  const [popups, setPopups] = useState<string[]>([]);

  const openConversation = useCallback(
    (conversationId: string) => {
      if (isDesktop) {
        setPopups((prev) => openPopup(prev, conversationId));
      } else {
        navigate(`/messages/${conversationId}`);
      }
    },
    [isDesktop, navigate],
  );

  const closeConversation = useCallback((conversationId: string) => {
    setPopups((prev) => closePopup(prev, conversationId));
  }, []);

  const value = useMemo<ChatPopupContextValue>(
    () => ({ openConversation, closeConversation, popups }),
    [openConversation, closeConversation, popups],
  );

  return <ChatPopupContext.Provider value={value}>{children}</ChatPopupContext.Provider>;
}

export function useChatPopups() {
  const ctx = useContext(ChatPopupContext);
  if (!ctx) throw new Error('useChatPopups must be used within ChatPopupProvider');
  return ctx;
}
