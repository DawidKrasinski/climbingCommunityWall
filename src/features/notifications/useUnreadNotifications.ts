import { useAuth } from '@/features/auth/AuthProvider';
import { useUnreadNotificationCount } from './unreadQueries';

/** Count of unread in-app notifications. */
export function useUnreadNotifications(): number {
  const { userId } = useAuth();
  return useUnreadNotificationCount(userId);
}
