import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase/client';
import { countUnreadNotifications } from '@/lib/notifications/unread';
import { subscribeNotificationInvalidation } from './notificationRealtime';

export const notificationsQueryKey = (userId: string | null) => ['notifications', userId] as const;

export const unreadNotificationsQueryKey = (userId: string | null) =>
  ['notifications-unread-count', userId] as const;

export async function fetchUnreadNotificationCount(userId: string): Promise<number> {
  const { data, error } = await supabase
    .from('notifications')
    .select('read')
    .eq('user_id', userId)
    .eq('read', false);
  if (error) throw error;
  return countUnreadNotifications(data ?? []);
}

export function useUnreadNotificationCount(userId: string | null): number {
  const qc = useQueryClient();

  const { data = 0 } = useQuery({
    queryKey: unreadNotificationsQueryKey(userId),
    enabled: !!userId,
    queryFn: () => fetchUnreadNotificationCount(userId!),
    retry: false,
  });

  useEffect(() => {
    if (!userId) return;

    const invalidate = () => {
      void qc.invalidateQueries({ queryKey: unreadNotificationsQueryKey(userId) });
      void qc.invalidateQueries({ queryKey: notificationsQueryKey(userId) });
    };

    return subscribeNotificationInvalidation(userId, invalidate);
  }, [userId, qc]);

  return data;
}

export async function markNotificationRead(userId: string, notificationId: string): Promise<void> {
  const { error } = await supabase
    .from('notifications')
    .update({ read: true })
    .eq('id', notificationId)
    .eq('user_id', userId);
  if (error) throw error;
}
