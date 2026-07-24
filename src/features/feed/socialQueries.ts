/**
 * Merged social feed from posts, climb_sessions, training_sessions, and events.
 *
 * @see docs/feed.md
 */

import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase/client';
import type { ClimbSession, Event, Post, Profile, TrainingSession } from '@/lib/supabase/database.types';

export type WithAuthor<T> = T & { author: Profile | null };

export type PostWithAuthor = WithAuthor<Post>;
export type SessionWithAuthor = WithAuthor<ClimbSession>;
export type TrainingWithAuthor = WithAuthor<TrainingSession>;
export type EventWithAuthor = WithAuthor<Event>;

export type SocialFeedItem =
  | { kind: 'post'; id: string; created_at: string; data: PostWithAuthor }
  | { kind: 'session'; id: string; created_at: string; data: SessionWithAuthor }
  | { kind: 'training'; id: string; created_at: string; data: TrainingWithAuthor }
  | { kind: 'event'; id: string; created_at: string; data: EventWithAuthor };

/** climb_sessions was renamed from climbs; join via logged_by column. */
const SESSION_AUTHOR_SELECT = '*, author:profiles!logged_by(*)';

function withAuthor<T extends { author?: Profile | null }>(row: T): WithAuthor<Omit<T, 'author'>> {
  const { author, ...rest } = row;
  return { ...rest, author: author ?? null };
}

function mapRows<T extends { author?: Profile | null }>(
  rows: T[] | null,
): WithAuthor<Omit<T, 'author'>>[] {
  return (rows ?? []).map((row) => withAuthor(row));
}

async function fetchSocialTable<T extends { author?: Profile | null }>(
  label: string,
  query: PromiseLike<{ data: T[] | null; error: { message: string } | null }>,
): Promise<T[]> {
  const result = await query;
  if (result.error) {
    console.warn(`[feed] ${label}: ${result.error.message}`);
    return [];
  }
  return result.data ?? [];
}

/** Fetch and merge four social tables into one chronologically sorted feed. */
export function useSocialFeed() {
  return useQuery({
    queryKey: ['feed', 'social'],
    queryFn: async (): Promise<SocialFeedItem[]> => {
      const [postRows, sessionRows, trainingRows, eventRows] = await Promise.all([
        fetchSocialTable(
          'posts',
          supabase
            .from('posts')
            .select('*, author:profiles!posts_author_id_fkey(*)')
            .order('created_at', { ascending: false })
            .limit(30),
        ),
        fetchSocialTable(
          'climb_sessions',
          supabase
            .from('climb_sessions')
            .select(SESSION_AUTHOR_SELECT)
            .order('created_at', { ascending: false })
            .limit(30),
        ),
        fetchSocialTable(
          'training_sessions',
          supabase
            .from('training_sessions')
            .select('*, author:profiles!training_sessions_user_id_fkey(*)')
            .order('created_at', { ascending: false })
            .limit(30),
        ),
        fetchSocialTable(
          'events',
          supabase
            .from('events')
            .select('*, author:profiles!events_organizer_id_fkey(*)')
            .order('created_at', { ascending: false })
            .limit(30),
        ),
      ]);

      const items: SocialFeedItem[] = [
        ...mapRows(postRows).map((p) => ({
          kind: 'post' as const,
          id: p.id,
          created_at: p.created_at,
          data: p as PostWithAuthor,
        })),
        ...mapRows(sessionRows).map((s) => ({
          kind: 'session' as const,
          id: s.id,
          created_at: s.created_at,
          data: s as SessionWithAuthor,
        })),
        ...mapRows(trainingRows).map((tr) => ({
          kind: 'training' as const,
          id: tr.id,
          created_at: tr.created_at,
          data: tr as TrainingWithAuthor,
        })),
        ...mapRows(eventRows).map((e) => ({
          kind: 'event' as const,
          id: e.id,
          created_at: e.created_at,
          data: e as EventWithAuthor,
        })),
      ];
      items.sort((a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? ''));
      return items;
    },
  });
}

export async function fetchUserSocialFeed(userId: string): Promise<SocialFeedItem[]> {
  const [postRows, sessionRows, trainingRows, eventRows] = await Promise.all([
    fetchSocialTable(
      'posts',
      supabase
        .from('posts')
        .select('*, author:profiles!posts_author_id_fkey(*)')
        .eq('author_id', userId)
        .order('created_at', { ascending: false })
        .limit(50),
    ),
    fetchSocialTable(
      'climb_sessions',
      supabase
        .from('climb_sessions')
        .select(SESSION_AUTHOR_SELECT)
        .eq('logged_by', userId)
        .order('created_at', { ascending: false })
        .limit(50),
    ),
    fetchSocialTable(
      'training_sessions',
      supabase
        .from('training_sessions')
        .select('*, author:profiles!training_sessions_user_id_fkey(*)')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(50),
    ),
    fetchSocialTable(
      'events',
      supabase
        .from('events')
        .select('*, author:profiles!events_organizer_id_fkey(*)')
        .eq('organizer_id', userId)
        .order('created_at', { ascending: false })
        .limit(50),
    ),
  ]);

  const items: SocialFeedItem[] = [
    ...mapRows(postRows).map((p) => ({
      kind: 'post' as const,
      id: p.id,
      created_at: p.created_at,
      data: p as PostWithAuthor,
    })),
    ...mapRows(sessionRows).map((s) => ({
      kind: 'session' as const,
      id: s.id,
      created_at: s.created_at,
      data: s as SessionWithAuthor,
    })),
    ...mapRows(trainingRows).map((tr) => ({
      kind: 'training' as const,
      id: tr.id,
      created_at: tr.created_at,
      data: tr as TrainingWithAuthor,
    })),
    ...mapRows(eventRows).map((e) => ({
      kind: 'event' as const,
      id: e.id,
      created_at: e.created_at,
      data: e as EventWithAuthor,
    })),
  ];
  items.sort((a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? ''));
  return items;
}

export async function fetchFeedItem(
  kind: SocialFeedItem['kind'],
  id: string,
): Promise<SocialFeedItem | null> {
  if (kind === 'post') {
    const { data, error } = await supabase
      .from('posts')
      .select('*, author:profiles!posts_author_id_fkey(*)')
      .eq('id', id)
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    return {
      kind: 'post',
      id: data.id,
      created_at: data.created_at,
      data: withAuthor(data as Post & { author?: Profile | null }),
    };
  }

  if (kind === 'session') {
    const { data, error } = await supabase
      .from('climb_sessions')
      .select(SESSION_AUTHOR_SELECT)
      .eq('id', id)
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    return {
      kind: 'session',
      id: data.id,
      created_at: data.created_at,
      data: withAuthor(data as ClimbSession & { author?: Profile | null }),
    };
  }

  if (kind === 'training') {
    const { data, error } = await supabase
      .from('training_sessions')
      .select('*, author:profiles!training_sessions_user_id_fkey(*)')
      .eq('id', id)
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    return {
      kind: 'training',
      id: data.id,
      created_at: data.created_at,
      data: withAuthor(data as TrainingSession & { author?: Profile | null }),
    };
  }

  const { data, error } = await supabase
    .from('events')
    .select('*, author:profiles!events_organizer_id_fkey(*)')
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return {
    kind: 'event',
    id: data.id,
    created_at: data.created_at,
    data: withAuthor(data as Event & { author?: Profile | null }),
  };
}

export function useFeedItem(kind: SocialFeedItem['kind'] | undefined, id: string | undefined) {
  return useQuery({
    queryKey: ['feed-item', kind, id],
    enabled: !!kind && !!id,
    queryFn: () => fetchFeedItem(kind!, id!),
  });
}
