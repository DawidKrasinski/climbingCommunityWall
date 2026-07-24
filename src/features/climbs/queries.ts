/**
 * Climb session logging and participant confirmation queries.
 *
 * @see docs/sessions-and-reviews.md
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase/client';
import type { Activity, ClimbSession, Profile, SessionParticipant } from '@/lib/supabase/database.types';
import { createTagInviteState } from '@/lib/rules/tags';

export interface ActivityInput {
  route_id?: string | null;
  rock_id?: string | null;
  climbing_type?: Activity['climbing_type'];
  grade?: string | null;
  difficulty?: string | null;
  notes?: string | null;
}

export interface LogSessionInput {
  logged_by: string;
  title?: string | null;
  location_text?: string | null;
  rock_id?: string | null;
  area_id?: string | null;
  climbing_type?: ClimbSession['climbing_type'];
  grade?: string | null;
  date: string;
  notes?: string | null;
  partnerIds: string[];
  activities: ActivityInput[];
  media_urls?: string[];
}

/** @deprecated alias */
export type LogClimbInput = LogSessionInput;

export function useLogSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: LogSessionInput): Promise<string> => {
      const { partnerIds, activities, ...session } = input;
      const { data, error } = await supabase
        .from('climb_sessions')
        .insert(session)
        .select('id')
        .single();
      if (error) throw error;
      const sessionId = data.id as string;

      // Logger is auto-confirmed participant
      await supabase.from('session_participants').insert({
        session_id: sessionId,
        user_id: input.logged_by,
        confirmed: true,
        confirmed_at: new Date().toISOString(),
      });

      // Consent-based tags for partners (no silent tagging)
      if (partnerIds.length) {
        const invites = partnerIds.map((uid) => ({
          ...createTagInviteState('session', sessionId, uid, input.logged_by),
        }));
        const { error: tagErr } = await supabase.from('tag_invites').insert(invites);
        if (tagErr) throw tagErr;

        await supabase.from('notifications').insert(
          partnerIds.map((uid) => ({
            user_id: uid,
            type: 'tag_invite',
            actor_id: input.logged_by,
            body: 'tagged you in a climb session',
            link: '/notifications',
          })),
        );
      }

      // Activities (multiple routes/sends in one session)
      if (activities.length) {
        const rows = activities.map((a) => ({
          session_id: sessionId,
          created_by: input.logged_by,
          ...a,
        }));
        const { error: actErr } = await supabase.from('activities').insert(rows);
        if (actErr) throw actErr;
      }

      return sessionId;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['sessions'] });
      qc.invalidateQueries({ queryKey: ['pending-sessions'] });
      qc.invalidateQueries({ queryKey: ['tag-invites'] });
    },
  });
}

/** @deprecated */
export const useLogClimb = useLogSession;

export interface PendingSession {
  participant: SessionParticipant;
  session: ClimbSession;
  logger: Profile | null;
}

export function usePendingSessions(userId: string | null) {
  return useQuery({
    queryKey: ['pending-sessions', userId],
    enabled: !!userId,
    queryFn: async (): Promise<PendingSession[]> => {
      const { data, error } = await supabase
        .from('session_participants')
        .select('*, climb_sessions:session_id(*)')
        .eq('user_id', userId!)
        .eq('confirmed', false);
      if (error) throw error;

      const rows = (data ?? []) as unknown as (SessionParticipant & { climb_sessions: ClimbSession })[];
      const result: PendingSession[] = [];
      for (const row of rows) {
        const { data: logger } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', row.climb_sessions.logged_by)
          .maybeSingle();
        result.push({
          participant: row,
          session: row.climb_sessions,
          logger: (logger as Profile) ?? null,
        });
      }
      return result;
    },
  });
}

/** @deprecated */
export const usePendingClimbs = usePendingSessions;

export function useConfirmSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ participantId }: { participantId: string }) => {
      const { error } = await supabase
        .from('session_participants')
        .update({ confirmed: true, confirmed_at: new Date().toISOString() })
        .eq('id', participantId);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['pending-sessions'] });
      qc.invalidateQueries({ queryKey: ['sessions'] });
      qc.invalidateQueries({ queryKey: ['profile'] });
    },
  });
}

/** @deprecated */
export const useConfirmClimb = useConfirmSession;

export interface SessionHistoryItem {
  session: ClimbSession;
  partners: Profile[];
  activities: Activity[];
}

export function useSessionHistory(userId: string | undefined) {
  return useQuery({
    queryKey: ['sessions', 'history', userId],
    enabled: !!userId,
    queryFn: async (): Promise<SessionHistoryItem[]> => {
      const { data: parts } = await supabase
        .from('session_participants')
        .select('session_id')
        .eq('user_id', userId!);
      const ids = (parts ?? []).map((p) => p.session_id);
      if (ids.length === 0) return [];

      const { data: sessions } = await supabase
        .from('climb_sessions')
        .select('*')
        .in('id', ids)
        .order('date', { ascending: false });

      const items: SessionHistoryItem[] = [];
      for (const session of (sessions ?? []) as ClimbSession[]) {
        const { data: cp } = await supabase
          .from('session_participants')
          .select('profiles:user_id(*)')
          .eq('session_id', session.id)
          .neq('user_id', userId!);
        const { data: acts } = await supabase
          .from('activities')
          .select('*')
          .eq('session_id', session.id);
        items.push({
          session,
          partners: ((cp ?? []) as unknown as { profiles: Profile }[])
            .map((r) => r.profiles)
            .filter(Boolean),
          activities: (acts as Activity[]) ?? [],
        });
      }
      return items;
    },
  });
}

/** @deprecated */
export const useClimbHistory = useSessionHistory;

export type PendingClimb = PendingSession;
export type ClimbHistoryItem = SessionHistoryItem;
