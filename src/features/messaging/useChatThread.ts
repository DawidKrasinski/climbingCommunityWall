import { useCallback, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase/client';
import { useAuth } from '@/features/auth/AuthProvider';
import { sanitizeText, LIMITS } from '@/lib/validation/schemas';
import { unreadConversationsQueryKey } from './unreadQueries';
import { MessageOutbox, newClientId } from './outbox';
import type { Message } from '@/lib/supabase/database.types';

const outbox = new MessageOutbox();

/**
 * Encapsulates a conversation thread: history load, realtime inserts,
 * read receipts, offline-tolerant + idempotent sending. Shared by the
 * full-screen chat (mobile) and the floating popup (desktop).
 */
export function useChatThread(
  conversationId: string | undefined,
  options?: { autoMarkRead?: boolean },
) {
  const { userId } = useAuth();
  const qc = useQueryClient();
  const autoMarkRead = options?.autoMarkRead ?? false;
  const [messages, setMessages] = useState<Message[]>([]);
  const sendingRef = useRef(false);

  const markRead = useCallback(async () => {
    if (!conversationId || !userId) return;
    const { error } = await supabase
      .from('conversation_participants')
      .update({ last_read_at: new Date().toISOString() })
      .eq('conversation_id', conversationId)
      .eq('user_id', userId);
    if (!error) {
      void qc.invalidateQueries({ queryKey: unreadConversationsQueryKey(userId) });
    }
  }, [conversationId, userId, qc]);

  useEffect(() => {
    if (!conversationId) return;
    let active = true;

    supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true })
      .then(({ data }) => {
        if (active && data) setMessages((data as Message[]).filter((m) => !m.deleted_at));
      });

    const channel = supabase
      .channel(`messages:${conversationId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const msg = payload.new as Message;
          if (msg.deleted_at) return;
          setMessages((prev) =>
            prev.some((m) => m.id === msg.id || (msg.client_id && m.client_id === msg.client_id))
              ? prev
              : [...prev, msg],
          );
        },
      )
      .subscribe();

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [conversationId]);

  // Full-screen chat: mark read while the thread is open.
  useEffect(() => {
    if (!autoMarkRead) return;
    void markRead();
  }, [autoMarkRead, conversationId, userId, messages.length, markRead]);

  async function deliver(clientId: string, body: string) {
    const { error } = await supabase.from('messages').insert({
      conversation_id: conversationId!,
      sender_id: userId!,
      body,
      client_id: clientId,
    });
    if (error && error.code !== '23505') throw error;
  }

  async function send(text: string) {
    const body = sanitizeText(text);
    if (!body || body.length > LIMITS.message || !conversationId || !userId) return;
    if (sendingRef.current) return;
    sendingRef.current = true;
    const clientId = newClientId();
    try {
      await deliver(clientId, body);
    } catch {
      outbox.enqueue({
        clientId,
        conversationId,
        senderId: userId,
        body,
        createdAt: new Date().toISOString(),
      });
    } finally {
      sendingRef.current = false;
    }
  }

  useEffect(() => {
    if (!conversationId || !userId) return;
    const flush = () =>
      void outbox.flush((m) =>
        m.conversationId === conversationId
          ? deliver(m.clientId, m.body)
          : Promise.reject(new Error('skip')),
      );
    flush();
    window.addEventListener('online', flush);
    return () => window.removeEventListener('online', flush);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationId, userId]);

  return { messages, send, userId, markRead };
}
