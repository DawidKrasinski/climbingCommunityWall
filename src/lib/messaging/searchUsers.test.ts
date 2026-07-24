import { describe, expect, it } from 'vitest';
import type { Profile } from '@/lib/supabase/database.types';
import type { ConversationSummary } from '@/features/messaging/queries';
import { findSharedConversationId, mergeUserSearchResults } from './searchUsers';

function profile(id: string, name: string): Profile {
  return {
    id,
    name,
    avatar_color: '#333',
    avatar_url: null,
    location: null,
    bio: null,
    grades: {},
    experience_level: null,
    verified: false,
    trust_score: 50,
    preferred_language: 'pl',
    onboarded: true,
    role: 'user',
    banned: false,
    flagged: false,
    created_at: '',
    updated_at: '',
  };
}

function convSummary(otherId: string, otherName: string, convId: string): ConversationSummary {
  const other = profile(otherId, otherName);
  return {
    conversation: {
      id: convId,
      partner_request_id: null,
      created_by: 'me',
      kind: 'direct',
      created_at: '2026-01-01',
    },
    other,
    participants: [other],
    displayName: otherName,
    isGroup: false,
    lastMessage: null,
  };
}

describe('findSharedConversationId', () => {
  it('returns the shared conversation when both users participate', () => {
    expect(findSharedConversationId(['a', 'b'], ['b', 'c'])).toBe('b');
  });

  it('returns null when there is no overlap', () => {
    expect(findSharedConversationId(['a'], ['b'])).toBeNull();
  });
});

describe('mergeUserSearchResults', () => {
  const conversations = [
    convSummary('u1', 'Anna Kowalska', 'c1'),
    convSummary('u2', 'Piotr Nowak', 'c2'),
  ];

  it('returns empty lists when query is blank', () => {
    expect(mergeUserSearchResults(conversations, [profile('u3', 'Jan Wiśniewski')], '')).toEqual({
      fromChats: [],
      otherUsers: [],
    });
  });

  it('prioritises existing chats before other matching profiles', () => {
    const result = mergeUserSearchResults(
      conversations,
      [profile('u1', 'Anna Kowalska'), profile('u3', 'Anna Zielińska')],
      'anna',
    );
    expect(result.fromChats.map((r) => r.profile.id)).toEqual(['u1']);
    expect(result.otherUsers.map((r) => r.profile.id)).toEqual(['u3']);
  });

  it('does not duplicate users who already have a chat', () => {
    const result = mergeUserSearchResults(conversations, [profile('u1', 'Anna Kowalska')], 'anna');
    expect(result.fromChats).toHaveLength(1);
    expect(result.otherUsers).toHaveLength(0);
  });

  it('matches case-insensitively', () => {
    const result = mergeUserSearchResults(conversations, [], 'PIOTR');
    expect(result.fromChats.map((r) => r.profile.id)).toEqual(['u2']);
  });
});
