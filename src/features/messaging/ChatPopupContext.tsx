import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { useIsDesktop } from '@/lib/useIsDesktop';
import { IncomingMessageHandler } from './IncomingMessageHandler';
import { IncomingNotificationHandler } from '@/features/notifications/IncomingNotificationHandler';
import { openPopup, closePopup, popupListFromConversationIds, MAX_POPUPS } from './popups';

interface ChatPopupContextValue {
  /** Open a conversation: floating popup on desktop, full route on mobile. */
  openConversation: (conversationId: string) => void;
  /** Open or focus a desktop popup (no navigation). Used for inbound message auto-open. */
  activateConversation: (conversationId: string) => void;
  /** Open up to MAX_POPUPS chats from a newest-first unread list (e.g. after page load). */
  activateConversations: (conversationIds: string[]) => void;
  /** Mark a desktop popup as the active one (visual highlight only). */
  focusConversation: (conversationId: string) => void;
  /** Set when the user explicitly opens a chat from the rail / toast (marks read once). */
  markReadOnOpen: string | null;
  consumeMarkReadOnOpen: (conversationId: string) => boolean;
  closeConversation: (conversationId: string) => void;
  popups: string[];
  focusedPopup: string | null;
}

const ChatPopupContext = createContext<ChatPopupContextValue | undefined>(undefined);

export function ChatPopupProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const isDesktop = useIsDesktop();
  const [popups, setPopups] = useState<string[]>([]);
  const [focusedPopup, setFocusedPopup] = useState<string | null>(null);
  const [markReadOnOpen, setMarkReadOnOpen] = useState<string | null>(null);

  const activateConversation = useCallback((conversationId: string) => {
    setPopups((prev) => openPopup(prev, conversationId));
  }, []);

  const focusConversation = useCallback((conversationId: string) => {
    setFocusedPopup(conversationId);
  }, []);

  const consumeMarkReadOnOpen = useCallback((conversationId: string) => {
    if (markReadOnOpen !== conversationId) return false;
    setMarkReadOnOpen(null);
    return true;
  }, [markReadOnOpen]);

  const activateConversations = useCallback((conversationIds: string[]) => {
    if (conversationIds.length === 0) return;
    setPopups(popupListFromConversationIds(conversationIds, MAX_POPUPS));
  }, []);

  const openConversation = useCallback(
    (conversationId: string) => {
      if (isDesktop) {
        activateConversation(conversationId);
        focusConversation(conversationId);
        setMarkReadOnOpen(conversationId);
      } else {
        navigate(`/messages/${conversationId}`);
      }
    },
    [isDesktop, navigate, activateConversation, focusConversation],
  );

  const closeConversation = useCallback((conversationId: string) => {
    setPopups((prev) => closePopup(prev, conversationId));
    setFocusedPopup((current) => (current === conversationId ? null : current));
    setMarkReadOnOpen((current) => (current === conversationId ? null : current));
  }, []);

  const value = useMemo<ChatPopupContextValue>(
    () => ({
      openConversation,
      activateConversation,
      activateConversations,
      focusConversation,
      markReadOnOpen,
      consumeMarkReadOnOpen,
      closeConversation,
      popups,
      focusedPopup,
    }),
    [
      openConversation,
      activateConversation,
      activateConversations,
      focusConversation,
      markReadOnOpen,
      consumeMarkReadOnOpen,
      closeConversation,
      popups,
      focusedPopup,
    ],
  );

  return (
    <ChatPopupContext.Provider value={value}>
      {children}
      <IncomingMessageHandler />
      <IncomingNotificationHandler />
    </ChatPopupContext.Provider>
  );
}

export function useChatPopups() {
  const ctx = useContext(ChatPopupContext);
  if (!ctx) throw new Error('useChatPopups must be used within ChatPopupProvider');
  return ctx;
}
