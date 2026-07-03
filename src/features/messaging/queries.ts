import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase/client';
import type { Conversation, Message, Profile } from '@/lib/supabase/database.types';

export interface ConversationSummary {
  conversation: Conversation;
  other: Profile | null;
  lastMessage: Message | null;
}

export function useConversations(userId: string | null) {
  return useQuery({
    queryKey: ['conversations', userId],
    enabled: !!userId,
    queryFn: async (): Promise<ConversationSummary[]> => {
      const { data: parts, error } = await supabase
        .from('conversation_participants')
        .select('conversation_id')
        .eq('user_id', userId!);
      if (error) throw error;

      const convIds = (parts ?? []).map((p) => p.conversation_id);
      if (convIds.length === 0) return [];

      const { data: convs } = await supabase
        .from('conversations')
        .select('*')
        .in('id', convIds)
        .order('created_at', { ascending: false });

      const summaries: ConversationSummary[] = [];
      for (const conversation of (convs ?? []) as Conversation[]) {
        const { data: otherPart } = await supabase
          .from('conversation_participants')
          .select('user_id, profiles:profiles!conversation_participants_user_id_fkey(*)')
          .eq('conversation_id', conversation.id)
          .neq('user_id', userId!)
          .limit(1)
          .maybeSingle();

        const { data: last } = await supabase
          .from('messages')
          .select('*')
          .eq('conversation_id', conversation.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        summaries.push({
          conversation,
          other: (otherPart?.profiles as unknown as Profile) ?? null,
          lastMessage: (last as Message) ?? null,
        });
      }
      // Sort by most recent message.
      summaries.sort((a, b) => {
        const ta = a.lastMessage?.created_at ?? a.conversation.created_at;
        const tb = b.lastMessage?.created_at ?? b.conversation.created_at;
        return tb.localeCompare(ta);
      });
      return summaries;
    },
  });
}

export interface ConversationContext {
  conversation: Conversation;
  other: Profile | null;
  requestLabel: string | null;
}

export function useConversationContext(conversationId: string | undefined, userId: string | null) {
  return useQuery({
    queryKey: ['conversation', conversationId],
    enabled: !!conversationId && !!userId,
    queryFn: async (): Promise<ConversationContext> => {
      const { data: conversation, error } = await supabase
        .from('conversations')
        .select('*')
        .eq('id', conversationId!)
        .single();
      if (error) throw error;

      const { data: otherPart } = await supabase
        .from('conversation_participants')
        .select('user_id, profiles:profiles!conversation_participants_user_id_fkey(*)')
        .eq('conversation_id', conversationId!)
        .neq('user_id', userId!)
        .limit(1)
        .maybeSingle();

      let requestLabel: string | null = null;
      if (conversation.partner_request_id) {
        const { data: req } = await supabase
          .from('partner_requests')
          .select('title, location_text')
          .eq('id', conversation.partner_request_id)
          .maybeSingle();
        requestLabel = req?.title || req?.location_text || null;
      }

      return {
        conversation: conversation as Conversation,
        other: (otherPart?.profiles as unknown as Profile) ?? null,
        requestLabel,
      };
    },
  });
}
