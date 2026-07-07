import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase/client';
import {
  conversationListTitle,
  shouldShowApplicationConversation,
  type ParticipantStatus,
} from '@/lib/rules/partner';
import { findSharedConversationId, mergeUserSearchResults } from '@/lib/messaging/searchUsers';
import type { Conversation, Message, Profile } from '@/lib/supabase/database.types';

export interface ConversationSummary {
  conversation: Conversation;
  other: Profile | null;
  participants: Profile[];
  displayName: string;
  isGroup: boolean;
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

      const requestIds = (convs ?? [])
        .map((c) => c.partner_request_id)
        .filter((id): id is string => !!id);

      const requestMap = new Map<string, { title: string | null; location_text: string | null }>();
      if (requestIds.length) {
        const { data: reqs } = await supabase
          .from('partner_requests')
          .select('id, title, location_text')
          .in('id', requestIds);
        (reqs ?? []).forEach((r) => requestMap.set(r.id, r));
      }

      const applicationConvIds = (convs ?? [])
        .filter((c) => c.kind === 'partner_application')
        .map((c) => c.id);

      const applicationStatus = new Map<string, ParticipantStatus>();
      if (applicationConvIds.length) {
        const { data: prp } = await supabase
          .from('partner_request_participants')
          .select('conversation_id, status')
          .eq('user_id', userId!)
          .in('conversation_id', applicationConvIds);
        (prp ?? []).forEach((row) => {
          if (row.conversation_id) {
            applicationStatus.set(row.conversation_id, row.status as ParticipantStatus);
          }
        });
      }

      const groupRequestIds = (convs ?? [])
        .filter((c) => c.kind === 'partner_group' && c.partner_request_id)
        .map((c) => c.partner_request_id as string);

      const canViewGroup = new Map<string, boolean>();
      if (groupRequestIds.length) {
        const { data: reqs } = await supabase
          .from('partner_requests')
          .select('id, author_id')
          .in('id', groupRequestIds);
        (reqs ?? []).forEach((r) => {
          if (r.author_id === userId) canViewGroup.set(r.id, true);
        });
        const { data: accepted } = await supabase
          .from('partner_request_participants')
          .select('request_id')
          .eq('user_id', userId!)
          .eq('status', 'accepted')
          .in('request_id', groupRequestIds);
        (accepted ?? []).forEach((row) => canViewGroup.set(row.request_id, true));
      }

      const summaries: ConversationSummary[] = [];
      for (const conversation of (convs ?? []) as Conversation[]) {
        if (
          conversation.kind === 'partner_group' &&
          conversation.partner_request_id &&
          !canViewGroup.get(conversation.partner_request_id)
        ) {
          continue;
        }

        if (
          conversation.kind === 'partner_application' &&
          !shouldShowApplicationConversation(applicationStatus.get(conversation.id))
        ) {
          continue;
        }

        const { data: allParts } = await supabase
          .from('conversation_participants')
          .select('user_id, profiles:profiles!conversation_participants_user_id_fkey(*)')
          .eq('conversation_id', conversation.id);

        const participants = (allParts ?? [])
          .map((p) => p.profiles as unknown as Profile)
          .filter(Boolean);
        const otherPart = (allParts ?? []).find((p) => p.user_id !== userId);
        const other = (otherPart?.profiles as unknown as Profile) ?? null;

        const req = conversation.partner_request_id
          ? requestMap.get(conversation.partner_request_id)
          : null;
        const requestTitle = req?.title || req?.location_text || null;
        const isGroup = conversation.kind === 'partner_group';

        const { data: last } = await supabase
          .from('messages')
          .select('*')
          .eq('conversation_id', conversation.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        summaries.push({
          conversation,
          other,
          participants,
          isGroup,
          displayName: conversationListTitle({
            kind: conversation.kind,
            requestTitle,
            otherName: other?.name ?? null,
          }),
          lastMessage: (last as Message) ?? null,
        });
      }

      summaries.sort((a, b) => {
        const ta = a.lastMessage?.created_at ?? a.conversation.created_at;
        const tb = b.lastMessage?.created_at ?? b.conversation.created_at;
        return tb.localeCompare(ta);
      });
      return summaries;
    },
  });
}

export interface PendingJoiner {
  userId: string;
  profile: Profile;
  status: ParticipantStatus;
}

export interface ConversationContext {
  conversation: Conversation;
  other: Profile | null;
  participants: Profile[];
  displayName: string;
  isGroup: boolean;
  isApplicationChat: boolean;
  requestLabel: string | null;
  requestId: string | null;
  viewerParticipantStatus: ParticipantStatus | null;
  pendingJoiner: PendingJoiner | null;
  joinerHasMessaged: boolean;
  canRespondToJoin: boolean;
}

export function useConversationContext(conversationId: string | undefined, userId: string | null) {
  return useQuery({
    queryKey: ['conversation', conversationId, userId],
    enabled: !!conversationId && !!userId,
    queryFn: async (): Promise<ConversationContext> => {
      const { data: conversation, error } = await supabase
        .from('conversations')
        .select('*')
        .eq('id', conversationId!)
        .single();
      if (error) throw error;

      const { data: allParts } = await supabase
        .from('conversation_participants')
        .select('user_id, profiles:profiles!conversation_participants_user_id_fkey(*)')
        .eq('conversation_id', conversationId!);

      const participants = (allParts ?? [])
        .map((p) => p.profiles as unknown as Profile)
        .filter(Boolean);
      const otherPart = (allParts ?? []).find((p) => p.user_id !== userId);
      const other = (otherPart?.profiles as unknown as Profile) ?? null;

      let requestLabel: string | null = null;
      let requestId: string | null = conversation.partner_request_id;
      let pendingJoiner: PendingJoiner | null = null;
      let canRespondToJoin = false;
      let joinerHasMessaged = false;
      let viewerParticipantStatus: ParticipantStatus | null = null;

      const isApplicationChat =
        !!conversation.partner_request_id &&
        conversation.kind !== 'partner_group' &&
        (conversation.kind === 'partner_application' || conversation.kind === 'direct');

      if (conversation.partner_request_id) {
        const { data: req } = await supabase
          .from('partner_requests')
          .select('id, title, location_text, author_id')
          .eq('id', conversation.partner_request_id)
          .maybeSingle();
        requestLabel = req?.title || req?.location_text || null;
        requestId = req?.id ?? requestId;

        const { data: viewerPart } = await supabase
          .from('partner_request_participants')
          .select('status')
          .eq('request_id', conversation.partner_request_id)
          .eq('user_id', userId!)
          .maybeSingle();
        viewerParticipantStatus = (viewerPart?.status as ParticipantStatus) ?? null;

        if (req?.author_id === userId && other && isApplicationChat) {
          const { data: prp } = await supabase
            .from('partner_request_participants')
            .select('status')
            .eq('request_id', conversation.partner_request_id)
            .eq('user_id', other.id)
            .maybeSingle();

          const status = (prp?.status as ParticipantStatus) ?? null;
          if (status === 'pending') {
            const { count } = await supabase
              .from('messages')
              .select('*', { count: 'exact', head: true })
              .eq('conversation_id', conversationId!)
              .eq('sender_id', other.id);
            joinerHasMessaged = (count ?? 0) > 0;
            pendingJoiner = { userId: other.id, profile: other, status };
            canRespondToJoin = joinerHasMessaged;
          }
        }
      }

      const isGroup = conversation.kind === 'partner_group';

      return {
        conversation: conversation as Conversation,
        other,
        participants,
        isGroup,
        isApplicationChat,
        displayName: conversationListTitle({
          kind: conversation.kind,
          requestTitle: requestLabel,
          otherName: other?.name ?? null,
        }),
        requestLabel,
        requestId,
        viewerParticipantStatus,
        pendingJoiner,
        joinerHasMessaged,
        canRespondToJoin,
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
    .insert({ id: convId, created_by: userId, kind: 'direct' });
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
