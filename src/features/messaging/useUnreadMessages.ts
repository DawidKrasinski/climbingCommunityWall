import { useAuth } from '@/features/auth/AuthProvider';
import { useUnreadSenderCount } from './unreadQueries';

/**
 * Count of people with unread inbound messages (one per direct conversation).
 */
export function useUnreadMessages(): number {
  const { userId } = useAuth();
  return useUnreadSenderCount(userId);
}
