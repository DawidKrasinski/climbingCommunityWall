import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase/client';
import type { Rock } from '@/lib/supabase/database.types';

export function useRocks(areaId?: string) {
  return useQuery({
    queryKey: ['rocks', areaId],
    enabled: !!areaId,
    queryFn: async (): Promise<Rock[]> => {
      const { data, error } = await supabase.from('rocks').select('*').eq('area_id', areaId!);
      if (error) throw error;
      return (data ?? []) as Rock[];
    },
  });
}
