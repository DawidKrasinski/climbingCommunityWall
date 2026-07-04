import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Star } from 'lucide-react';
import { useAuth } from '@/features/auth/AuthProvider';
import { supabase } from '@/lib/supabase/client';
import {
  isReviewNotification,
  reviewNotificationLines,
} from '@/lib/notifications/reviewNotification';
import {
  subscribeNotificationInserts,
  type InsertedNotification,
} from './notificationRealtime';

const seenNotificationIds = new Set<string>();
const profileNameCache = new Map<string, string>();

async function actorName(actorId: string | null): Promise<string | null> {
  if (!actorId) return null;

  const cached = profileNameCache.get(actorId);
  if (cached) return cached;

  const { data } = await supabase.from('profiles').select('name').eq('id', actorId).maybeSingle();
  const name = data?.name ?? '?';
  profileNameCache.set(actorId, name);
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

/** Toast + browser alerts for inbound notifications (reviews; messages handled separately). */
export function IncomingNotificationHandler() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { userId } = useAuth();
  const { pathname } = useLocation();
  const pathnameRef = useRef(pathname);
  const navigateRef = useRef(navigate);

  pathnameRef.current = pathname;
  navigateRef.current = navigate;

  useEffect(() => {
    if (!userId || typeof Notification === 'undefined') return;
    if (Notification.permission === 'default') {
      void Notification.requestPermission();
    }
  }, [userId]);

  useEffect(() => {
    if (!userId) return;

    async function onInbound(notification: InsertedNotification) {
      if (notification.user_id !== userId) return;
      if (!isReviewNotification(notification.type)) return;
      if (seenNotificationIds.has(notification.id)) return;

      seenNotificationIds.add(notification.id);
      if (seenNotificationIds.size > 500) {
        seenNotificationIds.clear();
        seenNotificationIds.add(notification.id);
      }

      const openPath = notification.link ?? `/profile/${userId}?tab=reviews`;
      const viewing =
        document.hasFocus() &&
        (pathnameRef.current === openPath || pathnameRef.current === '/notifications');

      if (viewing) return;

      const name = await actorName(notification.actor_id);
      const lines = reviewNotificationLines(
        { type: notification.type, actor: name ? { name } : null, body: notification.body },
        t,
      );
      const title = lines.actorName ?? t('notifications.title');
      const description = lines.actionText ?? notification.body ?? '';
      const open = () => navigateRef.current(openPath);

      toast.message(title, {
        description,
        icon: <Star size={16} className="text-yellow-400" fill="#facc15" />,
        action: { label: t('messages.alertOpen'), onClick: open },
      });
      showBrowserNotification(title, description, notification.id, open);
    }

    return subscribeNotificationInserts(userId, (notification) => {
      void onInbound(notification);
    });
  }, [userId, t]);

  return null;
}
