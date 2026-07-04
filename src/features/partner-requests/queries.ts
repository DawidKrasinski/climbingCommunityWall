import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase/client';
import type { PartnerRequest, Profile } from '@/lib/supabase/database.types';
import { isRequestActive } from '@/lib/rules/partner';

export interface PartnerRequestWithAuthor extends PartnerRequest {
  author: Profile | null;
  participant_count: number;
}

const SELECT = '*, author:profiles!partner_requests_author_id_fkey(*)';

export function usePartnerRequests() {
  return useQuery({
    queryKey: ['partner-requests'],
    queryFn: async (): Promise<PartnerRequestWithAuthor[]> => {
      const { data, error } = await supabase
        .from('partner_requests')
        .select(SELECT)
        .eq('status', 'open')
        .order('created_at', { ascending: false });
      if (error) throw error;

      // Hide expired (past-dated) requests even if still marked open.
      const rows = ((data ?? []) as unknown as PartnerRequestWithAuthor[])
        .map((r) => ({ ...r, author: r.author ?? null }))
        .filter((r) => isRequestActive({ status: r.status, date: r.date }));

      // Attach participant counts (responses) in one extra round-trip.
      const ids = rows.map((r) => r.id);
      if (ids.length) {
        const { data: parts } = await supabase
          .from('partner_request_participants')
          .select('request_id')
          .in('request_id', ids);
        const counts = new Map<string, number>();
        (parts ?? []).forEach((p) => counts.set(p.request_id, (counts.get(p.request_id) ?? 0) + 1));
        rows.forEach((r) => (r.participant_count = counts.get(r.id) ?? 0));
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
      return data.id as string;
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
      return data as string; // conversation id
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['partner-requests'] });
      qc.invalidateQueries({ queryKey: ['conversations'] });
    },
  });
}
