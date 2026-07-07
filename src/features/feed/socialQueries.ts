import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase/client';
import type { ClimbSession, Event, Post } from '@/lib/supabase/database.types';

export type SocialFeedItem =
  | { kind: 'post'; id: string; created_at: string; data: Post }
  | { kind: 'session'; id: string; created_at: string; data: ClimbSession }
  | { kind: 'event'; id: string; created_at: string; data: Event };

export function useSocialFeed() {
  return useQuery({
    queryKey: ['feed', 'social'],
    queryFn: async (): Promise<SocialFeedItem[]> => {
      const [posts, sessions, events] = await Promise.all([
        supabase.from('posts').select('*').order('created_at', { ascending: false }).limit(30),
        supabase.from('climb_sessions').select('*').order('created_at', { ascending: false }).limit(30),
        supabase.from('events').select('*').order('created_at', { ascending: false }).limit(30),
      ]);
      const items: SocialFeedItem[] = [
        ...(posts.data ?? []).map((p) => ({
          kind: 'post' as const,
          id: p.id,
          created_at: p.created_at,
          data: p as Post,
        })),
        ...(sessions.data ?? []).map((s) => ({
          kind: 'session' as const,
          id: s.id,
          created_at: s.created_at,
          data: s as ClimbSession,
        })),
        ...(events.data ?? []).map((e) => ({
          kind: 'event' as const,
          id: e.id,
          created_at: e.created_at,
          data: e as Event,
        })),
      ];
      items.sort((a, b) => b.created_at.localeCompare(a.created_at));
      return items;
    },
  });
}
