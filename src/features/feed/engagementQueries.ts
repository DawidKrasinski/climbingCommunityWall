import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabase/client';
import type { Profile } from '@/lib/supabase/database.types';
import type { FeedTargetKind } from '@/lib/feed/searchFeed';
import type { SocialFeedItem } from './socialQueries';
import { EMPTY_ENGAGEMENT, feedEngagementKey, type FeedEngagement } from './feedHelpers';

function engagementErrorMessage(error: unknown): string {
  if (error && typeof error === 'object' && 'message' in error) {
    return String((error as { message: string }).message);
  }
  return 'Error';
}

export type FeedComment = {
  id: string;
  target_type: FeedTargetKind;
  target_id: string;
  author_id: string;
  body: string;
  created_at: string;
  author: Profile | null;
};

const KINDS: FeedTargetKind[] = ['post', 'session', 'training', 'event'];

export function useFriendIds(userId: string | null) {
  return useQuery({
    queryKey: ['friend-ids', userId],
    enabled: !!userId,
    queryFn: async (): Promise<string[]> => {
      const { data: myParts, error } = await supabase
        .from('conversation_participants')
        .select('conversation_id')
        .eq('user_id', userId!);
      if (error) throw error;

      const convIds = (myParts ?? []).map((p) => p.conversation_id);
      if (convIds.length === 0) return [];

      const { data: others, error: oErr } = await supabase
        .from('conversation_participants')
        .select('user_id')
        .in('conversation_id', convIds)
        .neq('user_id', userId!);
      if (oErr) throw oErr;

      return [...new Set((others ?? []).map((o) => o.user_id))];
    },
  });
}

export function useFeedEngagement(items: SocialFeedItem[], userId: string | null) {
  const keys = items.map((i) => feedEngagementKey(i.kind, i.id)).join(',');

  return useQuery({
    queryKey: ['feed-engagement', keys, userId],
    enabled: items.length > 0,
    queryFn: async (): Promise<Map<string, FeedEngagement>> => {
      const map = new Map<string, FeedEngagement>();

      for (const kind of KINDS) {
        const ids = items.filter((i) => i.kind === kind).map((i) => i.id);
        if (ids.length === 0) continue;

        const [{ data: helpful, error: hErr }, { data: comments, error: cErr }] =
          await Promise.all([
            supabase
              .from('feed_helpful')
              .select('target_id, user_id')
              .eq('target_type', kind)
              .in('target_id', ids),
            supabase
              .from('feed_comments')
              .select('target_id')
              .eq('target_type', kind)
              .in('target_id', ids),
          ]);
        if (hErr) {
          console.warn(`[feed-engagement] helpful ${kind}:`, hErr.message);
          continue;
        }
        if (cErr) {
          console.warn(`[feed-engagement] comments ${kind}:`, cErr.message);
          continue;
        }

        const helpfulByTarget = new Map<string, { count: number; mine: boolean }>();
        for (const row of helpful ?? []) {
          const cur = helpfulByTarget.get(row.target_id) ?? { count: 0, mine: false };
          cur.count += 1;
          if (userId && row.user_id === userId) cur.mine = true;
          helpfulByTarget.set(row.target_id, cur);
        }

        const commentCounts = new Map<string, number>();
        for (const row of comments ?? []) {
          commentCounts.set(row.target_id, (commentCounts.get(row.target_id) ?? 0) + 1);
        }

        for (const id of ids) {
          const h = helpfulByTarget.get(id);
          map.set(feedEngagementKey(kind, id), {
            helpfulCount: h?.count ?? 0,
            commentCount: commentCounts.get(id) ?? 0,
            userHelpful: h?.mine ?? false,
          });
        }
      }

      return map;
    },
  });
}

export function useToggleHelpful(userId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      kind,
      id,
      marked,
    }: {
      kind: FeedTargetKind;
      id: string;
      marked: boolean;
    }) => {
      if (!userId) throw new Error('Not authenticated');
      if (marked) {
        const { error } = await supabase
          .from('feed_helpful')
          .delete()
          .eq('target_type', kind)
          .eq('target_id', id)
          .eq('user_id', userId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('feed_helpful').insert({
          target_type: kind,
          target_id: id,
          user_id: userId,
        });
        if (error && error.code !== '23505') throw error;
      }
    },
    onMutate: async ({ kind, id, marked }) => {
      await qc.cancelQueries({ queryKey: ['feed-engagement'] });
      const snapshots = qc.getQueriesData<Map<string, FeedEngagement>>({
        queryKey: ['feed-engagement'],
      });
      const key = feedEngagementKey(kind, id);
      for (const [queryKey, map] of snapshots) {
        if (!map) continue;
        const cur = map.get(key) ?? EMPTY_ENGAGEMENT;
        const next = new Map(map);
        next.set(key, {
          ...cur,
          userHelpful: !marked,
          helpfulCount: Math.max(0, cur.helpfulCount + (marked ? -1 : 1)),
        });
        qc.setQueryData(queryKey, next);
      }
      return { snapshots };
    },
    onError: (error, _vars, ctx) => {
      for (const [queryKey, data] of ctx?.snapshots ?? []) {
        qc.setQueryData(queryKey, data);
      }
      toast.error(engagementErrorMessage(error));
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: ['feed-engagement'] });
      void qc.invalidateQueries({ queryKey: ['notifications'] });
      void qc.invalidateQueries({ queryKey: ['notifications-unread-count'] });
    },
  });
}

export function useFeedComments(kind: FeedTargetKind, id: string, enabled: boolean) {
  return useQuery({
    queryKey: ['feed-comments', kind, id],
    enabled,
    queryFn: async (): Promise<FeedComment[]> => {
      const { data, error } = await supabase
        .from('feed_comments')
        .select('*, author:profiles!feed_comments_author_id_fkey(*)')
        .eq('target_type', kind)
        .eq('target_id', id)
        .order('created_at', { ascending: true });
      if (error) throw error;
      return (data ?? []).map((row) => ({
        ...(row as Omit<FeedComment, 'author'>),
        author: (row as { author?: Profile | null }).author ?? null,
      }));
    },
  });
}

export function useAddFeedComment(userId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      kind,
      id,
      body,
    }: {
      kind: FeedTargetKind;
      id: string;
      body: string;
    }) => {
      if (!userId) throw new Error('Not authenticated');
      const trimmed = body.trim();
      if (!trimmed) return;
      const { error } = await supabase.from('feed_comments').insert({
        target_type: kind,
        target_id: id,
        author_id: userId,
        body: trimmed,
      });
      if (error) throw error;
    },
    onMutate: async ({ kind, id }) => {
      await qc.cancelQueries({ queryKey: ['feed-engagement'] });
      const snapshots = qc.getQueriesData<Map<string, FeedEngagement>>({
        queryKey: ['feed-engagement'],
      });
      const key = feedEngagementKey(kind, id);
      for (const [queryKey, map] of snapshots) {
        if (!map) continue;
        const cur = map.get(key) ?? EMPTY_ENGAGEMENT;
        const next = new Map(map);
        next.set(key, { ...cur, commentCount: cur.commentCount + 1 });
        qc.setQueryData(queryKey, next);
      }
      return { snapshots };
    },
    onError: (error, _vars, ctx) => {
      for (const [queryKey, data] of ctx?.snapshots ?? []) {
        qc.setQueryData(queryKey, data);
      }
      toast.error(engagementErrorMessage(error));
    },
    onSettled: (_d, _e, vars) => {
      void qc.invalidateQueries({ queryKey: ['feed-comments', vars.kind, vars.id] });
      void qc.invalidateQueries({ queryKey: ['feed-engagement'] });
      void qc.invalidateQueries({ queryKey: ['notifications'] });
      void qc.invalidateQueries({ queryKey: ['notifications-unread-count'] });
    },
  });
}

export function getEngagement(
  map: Map<string, FeedEngagement> | undefined,
  kind: FeedTargetKind,
  id: string,
): FeedEngagement {
  return map?.get(feedEngagementKey(kind, id)) ?? EMPTY_ENGAGEMENT;
}
