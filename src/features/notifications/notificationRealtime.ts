import { supabase } from '@/lib/supabase/client';

export type InsertedNotification = {
  id: string;
  user_id: string;
  type: string;
  actor_id: string | null;
  body: string | null;
  link: string | null;
  target_label: string | null;
  read: boolean;
  created_at: string;
};

type NotificationChannelState = {
  channel: ReturnType<typeof supabase.channel>;
  invalidateListeners: Set<() => void>;
  insertListeners: Set<(notification: InsertedNotification) => void>;
};

const channels = new Map<string, NotificationChannelState>();

function ensureNotificationChannel(userId: string): NotificationChannelState {
  let state = channels.get(userId);
  if (state) return state;

  const invalidateListeners = new Set<() => void>();
  const insertListeners = new Set<(notification: InsertedNotification) => void>();

  const dispatchInvalidate = () => {
    for (const listener of invalidateListeners) listener();
  };

  const channel = supabase
    .channel(`notifications:${userId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${userId}`,
      },
      (payload) => {
        const notification = payload.new as InsertedNotification;
        for (const listener of insertListeners) listener(notification);
        dispatchInvalidate();
      },
    )
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${userId}`,
      },
      (payload) => {
        if (payload.eventType === 'INSERT') return;
        dispatchInvalidate();
      },
    )
    .subscribe();

  state = { channel, invalidateListeners, insertListeners };
  channels.set(userId, state);
  return state;
}

function releaseNotificationChannel(userId: string) {
  const state = channels.get(userId);
  if (!state) return;
  if (state.invalidateListeners.size === 0 && state.insertListeners.size === 0) {
    void supabase.removeChannel(state.channel);
    channels.delete(userId);
  }
}

/** One shared realtime channel per user; multiple hooks can listen safely. */
export function subscribeNotificationInvalidation(userId: string, handler: () => void): () => void {
  const state = ensureNotificationChannel(userId);
  state.invalidateListeners.add(handler);
  return () => {
    state.invalidateListeners.delete(handler);
    releaseNotificationChannel(userId);
  };
}

export function subscribeNotificationInserts(
  userId: string,
  handler: (notification: InsertedNotification) => void,
): () => void {
  const state = ensureNotificationChannel(userId);
  state.insertListeners.add(handler);
  return () => {
    state.insertListeners.delete(handler);
    releaseNotificationChannel(userId);
  };
}
