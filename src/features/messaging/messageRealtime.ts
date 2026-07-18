/**
 * Supabase Realtime subscription for new messages — one channel per user.
 *
 * @see docs/messaging.md
 */

import { supabase } from '@/lib/supabase/client';

export type InsertedMessage = {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  created_at: string;
};

type MessageChannelState = {
  channel: ReturnType<typeof supabase.channel>;
  invalidateListeners: Set<() => void>;
  insertListeners: Set<(msg: InsertedMessage) => void>;
};

const channels = new Map<string, MessageChannelState>();

function ensureMessageChannel(userId: string): MessageChannelState {
  let state = channels.get(userId);
  if (state) return state;

  const invalidateListeners = new Set<() => void>();
  const insertListeners = new Set<(msg: InsertedMessage) => void>();

  const dispatchInvalidate = () => {
    for (const listener of invalidateListeners) listener();
  };

  const channel = supabase
    .channel(`messages:${userId}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'messages' },
      (payload) => {
        const msg = payload.new as InsertedMessage;
        for (const listener of insertListeners) listener(msg);
        dispatchInvalidate();
      },
    )
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'conversation_participants',
        filter: `user_id=eq.${userId}`,
      },
      dispatchInvalidate,
    )
    .subscribe();

  state = { channel, invalidateListeners, insertListeners };
  channels.set(userId, state);
  return state;
}

function releaseMessageChannel(userId: string) {
  const state = channels.get(userId);
  if (!state) return;
  if (state.invalidateListeners.size === 0 && state.insertListeners.size === 0) {
    void supabase.removeChannel(state.channel);
    channels.delete(userId);
  }
}

export function subscribeMessageInserts(
  userId: string,
  handler: (msg: InsertedMessage) => void,
): () => void {
  const state = ensureMessageChannel(userId);
  state.insertListeners.add(handler);
  return () => {
    state.insertListeners.delete(handler);
    releaseMessageChannel(userId);
  };
}

export function subscribeUnreadInvalidation(userId: string, handler: () => void): () => void {
  const state = ensureMessageChannel(userId);
  state.invalidateListeners.add(handler);
  return () => {
    state.invalidateListeners.delete(handler);
    releaseMessageChannel(userId);
  };
}
