/**
 * Review CRUD and gating checks against shared confirmed sessions.
 *
 * @see docs/sessions-and-reviews.md
 * @see src/lib/rules/reviews.ts
 */

import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase/client';
import { evaluateReview } from '@/lib/rules/reviews';
import type { Review } from '@/lib/supabase/database.types';

export interface ReviewWithAuthor extends Review {
  reviewer: { id: string; name: string; avatar_color: string };
}

/** Invalidate profile and review queries after create/update/delete. */
export function invalidateReviewCaches(qc: QueryClient, revieweeId: string, reviewerId?: string) {
  qc.invalidateQueries({ queryKey: ['reviews', revieweeId] });
  qc.invalidateQueries({ queryKey: ['profile', revieweeId] });
  qc.invalidateQueries({ queryKey: ['profile-stats', revieweeId] });
  if (reviewerId) {
    qc.invalidateQueries({ queryKey: ['my-reviews', reviewerId, revieweeId] });
    qc.invalidateQueries({ queryKey: ['can-review', reviewerId, revieweeId] });
  }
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

export function useReviewById(reviewId: string | undefined) {
  return useQuery({
    queryKey: ['review', reviewId],
    enabled: !!reviewId,
    queryFn: async (): Promise<ReviewWithAuthor> => {
      const { data, error } = await supabase
        .from('reviews')
        .select('*, reviewer:profiles!reviews_reviewer_id_fkey(id,name,avatar_color)')
        .eq('id', reviewId!)
        .maybeSingle();
      if (error) throw error;
      if (!data) throw new Error('review_not_found');
      return data as unknown as ReviewWithAuthor;
    },
  });
}

/** Reviews the current user wrote about someone else. */
export function useMyReviewsFor(reviewerId: string | undefined, revieweeId: string | undefined) {
  return useQuery({
    queryKey: ['my-reviews', reviewerId, revieweeId],
    enabled: !!reviewerId && !!revieweeId && reviewerId !== revieweeId,
    queryFn: async (): Promise<Review[]> => {
      const { data, error } = await supabase
        .from('reviews')
        .select('*')
        .eq('reviewer_id', reviewerId!)
        .eq('reviewee_id', revieweeId!)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
}

async function sharedConfirmedSessionIds(a: string, b: string): Promise<string[]> {
  const { data: mine } = await supabase.from('session_participants').select('session_id').eq('user_id', a);
  const mySessions = (mine ?? []).map((c) => c.session_id);
  if (mySessions.length === 0) return [];

  const { data: theirs } = await supabase
    .from('session_participants')
    .select('session_id')
    .eq('user_id', b)
    .in('session_id', mySessions);
  const shared = [...new Set((theirs ?? []).map((c) => c.session_id))];
  if (shared.length === 0) return [];

  const { data: confirmed } = await supabase
    .from('climb_sessions')
    .select('id')
    .in('id', shared)
    .eq('confirmed', true);
  return (confirmed ?? []).map((c) => c.id);
}

/** Whether the current user can leave a new review (unreviewed confirmed session). */
export function useCanReview(reviewerId: string | null, revieweeId: string | undefined) {
  return useQuery({
    queryKey: ['can-review', reviewerId, revieweeId],
    enabled: !!reviewerId && !!revieweeId && reviewerId !== revieweeId,
    queryFn: async (): Promise<string | null> => {
      const shared = await sharedConfirmedSessionIds(reviewerId!, revieweeId!);
      if (shared.length === 0) return null;

      const { data: existing } = await supabase
        .from('reviews')
        .select('session_id')
        .eq('reviewer_id', reviewerId!)
        .eq('reviewee_id', revieweeId!);
      const reviewed = (existing ?? []).map((r) => r.session_id).filter(Boolean) as string[];

      const decision = evaluateReview({
        reviewerId,
        revieweeId: revieweeId!,
        sharedConfirmedClimbIds: shared,
        existingReviewClimbIds: reviewed,
      });
      return decision.allowed ? (decision.climbId ?? null) : null;
    },
  });
}

export function useReviewEligibility(reviewerId: string | undefined, revieweeId: string | undefined) {
  const { data: climbId, isLoading: gateLoading } = useCanReview(reviewerId ?? null, revieweeId);
  const { data: myReviews, isLoading: reviewsLoading } = useMyReviewsFor(reviewerId, revieweeId);

  return {
    isLoading: gateLoading || reviewsLoading,
    canCreate: !!climbId,
    climbId: climbId ?? null,
    myReviews: myReviews ?? [],
    canEdit: (myReviews?.length ?? 0) > 0,
    latestReview: myReviews?.[0] ?? null,
  };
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
      invalidateReviewCaches(qc, vars.reviewee_id, vars.reviewer_id);
    },
  });
}

export interface UpdateReviewInput {
  id: string;
  reviewee_id: string;
  reviewer_id: string;
  rating: number;
  tags: string[];
  comment: string | null;
}

export function useUpdateReview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: UpdateReviewInput) => {
      const { error } = await supabase
        .from('reviews')
        .update({
          rating: input.rating,
          tags: input.tags,
          comment: input.comment,
        })
        .eq('id', input.id)
        .eq('reviewer_id', input.reviewer_id);
      if (error) throw error;
    },
    onSuccess: (_d, vars) => {
      invalidateReviewCaches(qc, vars.reviewee_id, vars.reviewer_id);
      qc.invalidateQueries({ queryKey: ['review', vars.id] });
    },
  });
}
