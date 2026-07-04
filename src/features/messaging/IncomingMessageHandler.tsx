import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useAuth } from '@/features/auth/AuthProvider';
import { DESKTOP_BREAKPOINT } from '@/lib/useIsDesktop';
import { truncateMessagePreview } from '@/lib/messaging/messagePreview';
import { supabase } from '@/lib/supabase/client';
import { useChatPopups } from './ChatPopupContext';
import { subscribeMessageInserts, type InsertedMessage } from './messageRealtime';
import { openPopup, MAX_POPUPS, popupListFromConversationIds } from './popups';
import { fetchUnreadConversationIds, unreadConversationsQueryKey } from './unreadQueries';

const seenMessageIds = new Set<string>();
const profileNameCache = new Map<string, string>();

function isDesktopViewport(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia(`(min-width: ${DESKTOP_BREAKPOINT}px)`).matches
  );
}

async function senderName(senderId: string): Promise<string> {
  const cached = profileNameCache.get(senderId);
  if (cached) return cached;

  const { data } = await supabase.from('profiles').select('name').eq('id', senderId).maybeSingle();
  const name = data?.name ?? '?';
  profileNameCache.set(senderId, name);
  return name;
}

function showBrowserNotification(title: string, body: string, tag: string, onClick: () => void) {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;

  const notification = new Notification(title, {
    body,
    tag,
    icon: '/favicon.ico',
  });
  notification.onclick = () => {
    window.focus();
    onClick();
    notification.close();
  };
}

/** Global inbound message alerts + desktop auto-popup (max 3). */
export function IncomingMessageHandler() {
  const { t } = useTranslation();
  const { userId } = useAuth();
  const { pathname } = useLocation();
  const { activateConversation, activateConversations, openConversation, popups } = useChatPopups();
  const popupsRef = useRef(popups);
  const pathnameRef = useRef(pathname);
  const activateRef = useRef(activateConversation);
  const activateManyRef = useRef(activateConversations);
  const openRef = useRef(openConversation);
  const openedUnreadOnLoadRef = useRef(false);

  const { data: unreadOnLoad } = useQuery({
    queryKey: unreadConversationsQueryKey(userId),
    enabled: !!userId,
    queryFn: () => fetchUnreadConversationIds(userId!),
    retry: false,
  });

  popupsRef.current = popups;
  pathnameRef.current = pathname;
  activateRef.current = activateConversation;
  activateManyRef.current = activateConversations;
  openRef.current = openConversation;

  // After refresh: open popups for unread conversations (newest first, max 3).
  useEffect(() => {
    if (!userId || openedUnreadOnLoadRef.current || !unreadOnLoad?.length) return;
    if (!isDesktopViewport()) return;

    openedUnreadOnLoadRef.current = true;
    activateManyRef.current(unreadOnLoad);
    popupsRef.current = popupListFromConversationIds(unreadOnLoad, MAX_POPUPS);
  }, [userId, unreadOnLoad]);

  useEffect(() => {
    if (!userId || typeof Notification === 'undefined') return;
    if (Notification.permission === 'default') {
      void Notification.requestPermission();
    }
  }, [userId]);

  useEffect(() => {
    if (!userId) return;

    async function onInbound(msg: InsertedMessage) {
      if (msg.sender_id === userId) return;
      if (seenMessageIds.has(msg.id)) return;
      seenMessageIds.add(msg.id);
      if (seenMessageIds.size > 500) {
        seenMessageIds.clear();
        seenMessageIds.add(msg.id);
      }

      const convId = msg.conversation_id;

      if (isDesktopViewport()) {
        activateRef.current(convId);
        popupsRef.current = openPopup(popupsRef.current, convId, MAX_POPUPS);
      }

      const viewing =
        document.hasFocus() &&
        (popupsRef.current.includes(convId) || pathnameRef.current === `/messages/${convId}`);

      if (viewing) return;

      const name = await senderName(msg.sender_id);
      const preview = truncateMessagePreview(msg.body, 80);
      const open = () => openRef.current(convId);

      toast.message(name, {
        description: preview,
        action: { label: t('messages.alertOpen'), onClick: open },
      });
      showBrowserNotification(name, preview, convId, open);
    }

    return subscribeMessageInserts(userId, (msg) => {
      void onInbound(msg);
    });
  }, [userId, t]);

  return null;
}
