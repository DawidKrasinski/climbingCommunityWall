import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase/client';
import type { TagInvite } from '@/lib/supabase/database.types';
import { onTagRejected } from '@/lib/rules/tags';

export function usePendingTagInvites(userId: string | null) {
  return useQuery({
    queryKey: ['tag-invites', userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('tag_invites')
        .select('*, inviter:invited_by(name, avatar_color), tagged:tagged_user_id(name)')
        .eq('tagged_user_id', userId!)
        .eq('status', 'pending')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as TagInvite[];
    },
  });
}

export function useRespondTagInvite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      inviteId,
      accept,
      invite,
    }: {
      inviteId: string;
      accept: boolean;
      invite: Pick<TagInvite, 'target_type' | 'target_id' | 'tagged_user_id' | 'invited_by'>;
    }) => {
      const status = accept ? 'accepted' : 'rejected';
      const { error } = await supabase
        .from('tag_invites')
        .update({ status, responded_at: new Date().toISOString() })
        .eq('id', inviteId);
      if (error) throw error;

      if (accept && invite.target_type === 'session') {
        await supabase.from('session_participants').insert({
          session_id: invite.target_id,
          user_id: invite.tagged_user_id,
          confirmed: false,
        });
      }

      if (!accept && onTagRejected().removeTag && invite.target_type === 'session') {
        await supabase
          .from('session_participants')
          .delete()
          .eq('session_id', invite.target_id)
          .eq('user_id', invite.tagged_user_id);
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tag-invites'] });
      qc.invalidateQueries({ queryKey: ['pending-sessions'] });
      qc.invalidateQueries({ queryKey: ['notifications'] });
      qc.invalidateQueries({ queryKey: ['notifications-unread-count'] });
    },
  });
}
