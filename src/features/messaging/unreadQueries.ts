import { useEffect, useMemo, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  countUnreadSenders,
  sortUnreadConversationIds,
  type InboundMessage,
  type ReadCursor,
  unreadConversationIds,
} from '@/lib/messaging/unread';
import { supabase } from '@/lib/supabase/client';
import { subscribeUnreadInvalidation } from './messageRealtime';

export const unreadConversationsQueryKey = (userId: string | null) =>
  ['unread-conversations', userId] as const;

export async function fetchUnreadConversationIds(userId: string): Promise<string[]> {
  const { data: parts, error } = await supabase
    .from('conversation_participants')
    .select('conversation_id, last_read_at')
    .eq('user_id', userId);
  if (error) throw error;

  const cursors: ReadCursor[] = (parts ?? []).map((p) => ({
    conversationId: p.conversation_id,
    lastReadAt: p.last_read_at,
  }));
  if (cursors.length === 0) return [];

  const convIds = cursors.map((c) => c.conversationId);
  const { data: messages, error: msgErr } = await supabase
    .from('messages')
    .select('conversation_id, sender_id, created_at')
    .in('conversation_id', convIds)
    .neq('sender_id', userId);
  if (msgErr) throw msgErr;

  const byConversation = new Map<string, InboundMessage[]>();
  for (const row of messages ?? []) {
    const list = byConversation.get(row.conversation_id) ?? [];
    list.push({
      conversationId: row.conversation_id,
      senderId: row.sender_id,
      createdAt: row.created_at,
    });
    byConversation.set(row.conversation_id, list);
  }

  return sortUnreadConversationIds(userId, cursors, byConversation);
}

export function useUnreadConversationIds(userId: string | null): Set<string> {
  const qc = useQueryClient();

  const { data } = useQuery({
    queryKey: unreadConversationsQueryKey(userId),
    enabled: !!userId,
    queryFn: () => fetchUnreadConversationIds(userId!),
    retry: false,
  });

  useEffect(() => {
    if (!userId) return;

    const invalidate = () => {
      void qc.invalidateQueries({ queryKey: unreadConversationsQueryKey(userId) });
    };

    return subscribeUnreadInvalidation(userId, invalidate);
  }, [userId, qc]);

  return useMemo(() => new Set(data ?? []), [data]);
}

/** Number of people (DM threads) with unread inbound messages. */
export function useUnreadSenderCount(userId: string | null): number {
  return countUnreadSenders(useUnreadConversationIds(userId));
}
