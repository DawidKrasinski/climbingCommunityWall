import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase/client';
import { findSharedConversationId, mergeUserSearchResults } from '@/lib/messaging/searchUsers';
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

export function useMessageUserSearch(userId: string | null, query: string) {
  const trimmed = query.trim();
  const { data: conversations = [] } = useConversations(userId);

  const { data: profiles = [], isLoading } = useQuery({
    queryKey: ['message-user-search', trimmed],
    enabled: !!userId && trimmed.length >= 2,
    queryFn: async (): Promise<Profile[]> => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .ilike('name', `%${trimmed}%`)
        .neq('id', userId!)
        .eq('banned', false)
        .limit(20);
      if (error) throw error;
      return (data ?? []) as Profile[];
    },
  });

  const results = useMemo(
    () => mergeUserSearchResults(conversations, profiles, trimmed),
    [conversations, profiles, trimmed],
  );

  return { results, isSearching: trimmed.length >= 2, isLoading };
}

/** Open (or reuse) a direct conversation between two users. */
export async function findOrCreateDirectConversation(
  userId: string,
  otherUserId: string,
): Promise<string> {
  const { data, error } = await supabase.rpc('get_or_create_direct_conversation', {
    p_other_user: otherUserId,
  });
  if (!error && data) return data as string;

  const rpcMissing =
    error?.code === 'PGRST202' ||
    error?.code === '42883' ||
    error?.message?.includes('get_or_create_direct_conversation');

  if (rpcMissing) {
    const shared = await findExistingDirectConversation(userId, otherUserId);
    if (shared) return shared;
    return createDirectConversationWithoutSelect(userId, otherUserId);
  }

  if (error) throw error;
  throw new Error('Failed to open conversation');
}

async function findExistingDirectConversation(
  userId: string,
  otherUserId: string,
): Promise<string | null> {
  const { data: myParts, error: myErr } = await supabase
    .from('conversation_participants')
    .select('conversation_id')
    .eq('user_id', userId);
  if (myErr) throw myErr;

  const myConvIds = (myParts ?? []).map((p) => p.conversation_id);
  if (myConvIds.length === 0) return null;

  const { data: theirParts, error: theirErr } = await supabase
    .from('conversation_participants')
    .select('conversation_id')
    .eq('user_id', otherUserId)
    .in('conversation_id', myConvIds);
  if (theirErr) throw theirErr;

  return findSharedConversationId(myConvIds, (theirParts ?? []).map((p) => p.conversation_id));
}

async function createDirectConversationWithoutSelect(
  userId: string,
  otherUserId: string,
): Promise<string> {
  const convId = crypto.randomUUID();
  const { error: convErr } = await supabase
    .from('conversations')
    .insert({ id: convId, created_by: userId });
  if (convErr) throw convErr;

  const { error: selfErr } = await supabase
    .from('conversation_participants')
    .insert({ conversation_id: convId, user_id: userId });
  if (selfErr) throw selfErr;

  const { error: otherErr } = await supabase
    .from('conversation_participants')
    .insert({ conversation_id: convId, user_id: otherUserId });
  if (otherErr) throw otherErr;

  return convId;
}
