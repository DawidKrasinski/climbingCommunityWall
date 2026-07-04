import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase/client';
import { mergeProfileActivity, type ProfileActivityItem } from '@/lib/profile/profileActivity';
import type { PartnerRequest, Route } from '@/lib/supabase/database.types';
import { fetchUserSocialFeed } from '@/features/feed/socialQueries';

async function fetchTable<T>(
  label: string,
  query: PromiseLike<{ data: T[] | null; error: { message: string } | null }>,
): Promise<T[]> {
  const result = await query;
  if (result.error) {
    console.warn(`[profile-activity] ${label}: ${result.error.message}`);
    return [];
  }
  return result.data ?? [];
}

export function useProfileActivity(userId: string | undefined) {
  return useQuery({
    queryKey: ['profile-activity', userId],
    enabled: !!userId,
    queryFn: async (): Promise<ProfileActivityItem[]> => {
      const [social, routes, requests] = await Promise.all([
        fetchUserSocialFeed(userId!),
        fetchTable(
          'routes',
          supabase
            .from('routes')
            .select('*')
            .eq('created_by', userId!)
            .order('created_at', { ascending: false })
            .limit(50),
        ),
        fetchTable(
          'partner_requests',
          supabase
            .from('partner_requests')
            .select('*')
            .eq('author_id', userId!)
            .order('created_at', { ascending: false })
            .limit(50),
        ),
      ]);

      return mergeProfileActivity({
        social,
        routes: routes as Route[],
        partnerRequests: requests as PartnerRequest[],
      });
    },
  });
}
