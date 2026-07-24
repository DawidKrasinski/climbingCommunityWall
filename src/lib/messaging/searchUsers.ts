/**
 * User search for starting or finding DM threads — chats ranked above strangers.
 */

import type { ConversationSummary } from '@/features/messaging/queries';
import type { Profile } from '@/lib/supabase/database.types';

export interface UserSearchResult {
  profile: Profile;
  conversationId: string | null;
}

export interface MergedUserSearch {
  fromChats: UserSearchResult[];
  otherUsers: UserSearchResult[];
}

function matchesName(name: string, query: string): boolean {
  return name.toLowerCase().includes(query.toLowerCase());
}

/** First shared conversation id between two participant lists, if any. */
export function findSharedConversationId(myConvIds: string[], theirConvIds: string[]): string | null {
  const theirs = new Set(theirConvIds);
  return myConvIds.find((id) => theirs.has(id)) ?? null;
}

/** Existing chats first, then profiles without a conversation yet. */
export function mergeUserSearchResults(
  conversations: ConversationSummary[],
  profiles: Profile[],
  query: string,
): MergedUserSearch {
  const trimmed = query.trim();
  if (!trimmed) return { fromChats: [], otherUsers: [] };

  const chatUserIds = new Set<string>();

  const fromChats: UserSearchResult[] = [];
  for (const { conversation, other } of conversations) {
    if (!other || !matchesName(other.name, trimmed)) continue;
    chatUserIds.add(other.id);
    fromChats.push({ profile: other, conversationId: conversation.id });
  }

  const otherUsers: UserSearchResult[] = [];
  for (const profile of profiles) {
    if (chatUserIds.has(profile.id)) continue;
    if (!matchesName(profile.name, trimmed)) continue;
    otherUsers.push({ profile, conversationId: null });
  }

  return { fromChats, otherUsers };
}
