import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase/client';
import type { Credential, Profile } from '@/lib/supabase/database.types';

export function useProfile(userId: string | undefined) {
  return useQuery({
    queryKey: ['profile', userId],
    enabled: !!userId,
    queryFn: async (): Promise<Profile> => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId!)
        .single();
      if (error) throw error;
      return data as Profile;
    },
  });
}

export interface ProfileStats {
  climbs: number;
  partners: number;
  reviews: number;
  routes: number;
}

export function useProfileStats(userId: string | undefined) {
  return useQuery({
    queryKey: ['profile-stats', userId],
    enabled: !!userId,
    queryFn: async (): Promise<ProfileStats> => {
      const [climbs, reviews, routes, partners] = await Promise.all([
        supabase
          .from('session_participants')
          .select('session_id', { count: 'exact', head: true })
          .eq('user_id', userId!),
        supabase
          .from('reviews')
          .select('id', { count: 'exact', head: true })
          .eq('reviewee_id', userId!),
        supabase
          .from('routes')
          .select('id', { count: 'exact', head: true })
          .eq('created_by', userId!),
        supabase
          .from('partner_request_participants')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', userId!),
      ]);
      return {
        climbs: climbs.count ?? 0,
        reviews: reviews.count ?? 0,
        routes: routes.count ?? 0,
        partners: partners.count ?? 0,
      };
    },
  });
}

export function useCredentials(userId: string | undefined) {
  return useQuery({
    queryKey: ['credentials', userId],
    enabled: !!userId,
    queryFn: async (): Promise<Credential[]> => {
      const { data, error } = await supabase
        .from('credentials')
        .select('*')
        .eq('user_id', userId!)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as Credential[];
    },
  });
}

/** @deprecated */
export const useCertifications = useCredentials;
