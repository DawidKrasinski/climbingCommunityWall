import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase/client';
import type { Review } from '@/lib/supabase/database.types';

export interface ReviewWithAuthor extends Review {
  reviewer: { id: string; name: string; avatar_color: string };
}

export function useReviewsFor(userId: string | undefined) {
  return useQuery({
    queryKey: ['reviews', userId],
    enabled: !!userId,
    queryFn: async (): Promise<ReviewWithAuthor[]> => {
      const { data, error } = await supabase
        .from('reviews')
        .select('*, reviewer:profiles!reviews_reviewer_id_fkey(id,name,avatar_color)')
        .eq('reviewee_id', userId!)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as ReviewWithAuthor[];
    },
  });
}

/** Whether the current user shares a confirmed session with the target (review gate). */
export function useCanReview(reviewerId: string | null, revieweeId: string | undefined) {
  return useQuery({
    queryKey: ['can-review', reviewerId, revieweeId],
    enabled: !!reviewerId && !!revieweeId && reviewerId !== revieweeId,
    queryFn: async (): Promise<string | null> => {
      const { data: mine } = await supabase
        .from('session_participants')
        .select('session_id')
        .eq('user_id', reviewerId!);
      const mySessions = (mine ?? []).map((c) => c.session_id);
      if (mySessions.length === 0) return null;

      const { data: theirs } = await supabase
        .from('session_participants')
        .select('session_id')
        .eq('user_id', revieweeId!)
        .in('session_id', mySessions);
      const shared = (theirs ?? []).map((c) => c.session_id);
      if (shared.length === 0) return null;

      const { data: confirmed } = await supabase
        .from('climb_sessions')
        .select('id')
        .in('id', shared)
        .eq('confirmed', true)
        .limit(1)
        .maybeSingle();
      return confirmed?.id ?? null;
    },
  });
}

export interface SubmitReviewInput {
  reviewer_id: string;
  reviewee_id: string;
  session_id: string | null;
  rating: number;
  tags: string[];
  comment: string | null;
}

export function useSubmitReview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: SubmitReviewInput) => {
      const { error } = await supabase.from('reviews').insert(input);
      if (error) throw error;
    },
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ['reviews', vars.reviewee_id] });
      qc.invalidateQueries({ queryKey: ['profile', vars.reviewee_id] });
    },
  });
}
