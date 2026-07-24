/**
 * Partner request queries and mutations (feed list, join, open group).
 *
 * @see docs/partner-requests.md
 * @see src/lib/rules/partner.ts for pure decision logic
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase/client';
import type { PartnerParticipantStatus, PartnerRequest, Profile } from '@/lib/supabase/database.types';
import { isRequestActive } from '@/lib/rules/partner';

export interface PartnerRequestWithAuthor extends PartnerRequest {
  author: Profile | null;
  participant_count: number;
  pending_joiners: PendingJoinerSummary[];
  viewer_participant_status: PartnerParticipantStatus | null;
}

export interface PendingJoinerSummary {
  user_id: string;
  conversation_id: string | null;
  profile: Profile | null;
}

const SELECT = '*, author:profiles!partner_requests_author_id_fkey(*)';

/** Open partner requests for the feed, enriched with participant counts and viewer status. */
export function usePartnerRequests(userId: string | null) {
  return useQuery({
    queryKey: ['partner-requests', userId],
    queryFn: async (): Promise<PartnerRequestWithAuthor[]> => {
      const { data, error } = await supabase
        .from('partner_requests')
        .select(SELECT)
        .eq('status', 'open')
        .order('created_at', { ascending: false });
      if (error) throw error;

      const rows = ((data ?? []) as unknown as PartnerRequestWithAuthor[])
        .map((r) => ({ ...r, author: r.author ?? null }))
        .filter((r) => isRequestActive({ status: r.status, date: r.date }));

      const ids = rows.map((r) => r.id);
      if (ids.length) {
        const { data: parts } = await supabase
          .from('partner_request_participants')
          .select('request_id')
          .in('request_id', ids)
          .eq('status', 'accepted');
        const counts = new Map<string, number>();
        (parts ?? []).forEach((p) => counts.set(p.request_id, (counts.get(p.request_id) ?? 0) + 1));
        rows.forEach((r) => {
          r.participant_count = counts.get(r.id) ?? 0;
          r.pending_joiners = [];
          r.viewer_participant_status = null;
        });

        if (userId) {
          const { data: mine } = await supabase
            .from('partner_request_participants')
            .select('request_id, status')
            .eq('user_id', userId)
            .in('request_id', ids);
          (mine ?? []).forEach((p) => {
            const row = rows.find((r) => r.id === p.request_id);
            if (row) row.viewer_participant_status = p.status as PartnerParticipantStatus;
          });
        }

        const { data: pending } = await supabase
          .from('partner_request_participants')
          .select(
            'request_id, user_id, conversation_id, profile:profiles!partner_request_participants_user_id_fkey(*)',
          )
          .in('request_id', ids)
          .eq('status', 'pending');
        (pending ?? []).forEach((p) => {
          const row = rows.find((r) => r.id === p.request_id);
          if (!row) return;
          row.pending_joiners.push({
            user_id: p.user_id,
            conversation_id: p.conversation_id,
            profile: (p.profile as unknown as Profile) ?? null,
          });
        });
      } else {
        rows.forEach((r) => {
          r.participant_count = 0;
          r.pending_joiners = [];
          r.viewer_participant_status = null;
        });
      }
      return rows;
    },
  });
}

export function usePartnerRequest(id: string | undefined) {
  return useQuery({
    queryKey: ['partner-request', id],
    enabled: !!id,
    queryFn: async (): Promise<PartnerRequestWithAuthor> => {
      const { data, error } = await supabase
        .from('partner_requests')
        .select(SELECT)
        .eq('id', id!)
        .single();
      if (error) throw error;
      const row = data as unknown as PartnerRequestWithAuthor;
      return { ...row, author: row.author ?? null };
    },
  });
}

export interface CreatePartnerRequestInput {
  author_id: string;
  title?: string | null;
  location_text?: string | null;
  climbing_type?: PartnerRequest['climbing_type'];
  grade_min?: string | null;
  grade_max?: string | null;
  experience_level?: PartnerRequest['experience_level'];
  date?: string | null;
  has_gear?: boolean | null;
  group_size?: number | null;
  notes?: string | null;
}

export function useCreatePartnerRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreatePartnerRequestInput) => {
      const { data, error } = await supabase
        .from('partner_requests')
        .insert(input)
        .select('id')
        .single();
      if (error) throw error;

      const { data: row, error: fetchErr } = await supabase
        .from('partner_requests')
        .select('group_conversation_id')
        .eq('id', data.id)
        .single();
      if (fetchErr) throw fetchErr;

      return {
        id: data.id as string,
        group_conversation_id: (row?.group_conversation_id as string | null) ?? null,
      };
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['partner-requests'] }),
  });
}

export function useJoinPartnerRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (requestId: string): Promise<string> => {
      const { data, error } = await supabase.rpc('join_partner_request', { p_request: requestId });
      if (error) throw error;
      return data as string;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['partner-requests'] });
      qc.invalidateQueries({ queryKey: ['conversations'] });
    },
  });
}

export function useRespondPartnerJoin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      requestId,
      userId,
      accept,
    }: {
      requestId: string;
      userId: string;
      accept: boolean;
    }): Promise<string | null> => {
      const { data, error } = await supabase.rpc('respond_partner_join', {
        p_request: requestId,
        p_user: userId,
        p_accept: accept,
      });
      if (error) throw error;
      return (data as string | null) ?? null;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['partner-requests'] });
      qc.invalidateQueries({ queryKey: ['conversations'] });
      qc.invalidateQueries({ queryKey: ['conversation'] });
    },
  });
}

/** Opens (or creates) the group chat for a partner request. */
export async function openPartnerRequestGroup(requestId: string): Promise<string> {
  const { data, error } = await supabase.rpc('ensure_partner_request_group', {
    p_request: requestId,
  });
  if (error) throw error;
  if (!data) throw new Error('Group chat unavailable');
  return data as string;
}
