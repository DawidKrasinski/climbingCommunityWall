import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase/client';
import type { Area } from '@/lib/supabase/database.types';

export function useAreas() {
  return useQuery({
    queryKey: ['areas'],
    queryFn: async (): Promise<Area[]> => {
      const { data, error } = await supabase.from('areas').select('*').order('name');
      if (error) throw error;
      return (data ?? []) as Area[];
    },
  });
}
