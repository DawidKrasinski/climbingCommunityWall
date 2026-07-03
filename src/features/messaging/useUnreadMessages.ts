import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { useAuth } from '@/features/auth/AuthProvider';

/**
 * Lightweight unread counter: counts conversations with messages newer than the
 * user's last_read_at. Refreshed on realtime message inserts.
 */
export function useUnreadMessages(): number {
  const { userId } = useAuth();
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!userId) return;
    let active = true;

    async function recompute() {
      const { data: parts } = await supabase
        .from('conversation_participants')
        .select('conversation_id, last_read_at')
        .eq('user_id', userId!);
      if (!parts) return;

      let unread = 0;
      for (const p of parts) {
        const q = supabase
          .from('messages')
          .select('id', { count: 'exact', head: true })
          .eq('conversation_id', p.conversation_id)
          .neq('sender_id', userId!);
        if (p.last_read_at) q.gt('created_at', p.last_read_at);
        const { count: c } = await q;
        if (c && c > 0) unread += 1;
      }
      if (active) setCount(unread);
    }

    recompute();

    const channel = supabase
      .channel('unread-messages')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, () => {
        recompute();
      })
      .subscribe();

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [userId]);

  return count;
}
