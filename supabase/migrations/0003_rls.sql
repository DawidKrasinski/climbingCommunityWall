-- ============================================================================
-- Row Level Security
-- Principle: authenticated users can read public community data; users can only
-- write their own rows; private data (conversations/messages) is restricted to
-- participants.
-- ============================================================================

-- Helper avoids recursive policy evaluation on conversation_participants.
create or replace function public.is_conversation_participant(p_conv uuid, p_user uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.conversation_participants
    where conversation_id = p_conv and user_id = p_user
  );
$$;

-- ── Enable RLS ──────────────────────────────────────────────────────────────
alter table public.profiles                     enable row level security;
alter table public.areas                         enable row level security;
alter table public.rocks                         enable row level security;
alter table public.routes                        enable row level security;
alter table public.partner_requests              enable row level security;
alter table public.partner_request_participants  enable row level security;
alter table public.conversations                 enable row level security;
alter table public.conversation_participants     enable row level security;
alter table public.messages                      enable row level security;
alter table public.climbs                        enable row level security;
alter table public.climb_participants            enable row level security;
alter table public.reviews                       enable row level security;
alter table public.certifications                enable row level security;
alter table public.notifications                 enable row level security;

-- ── Profiles ────────────────────────────────────────────────────────────────
drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles
  for select to authenticated using (true);

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own on public.profiles
  for insert to authenticated with check (id = auth.uid());

-- ── Atlas (read all, write own; community editing layered on later) ─────────
drop policy if exists areas_read on public.areas;
create policy areas_read on public.areas for select to authenticated using (true);
drop policy if exists areas_write on public.areas;
create policy areas_write on public.areas for insert to authenticated with check (created_by = auth.uid());
drop policy if exists areas_update on public.areas;
create policy areas_update on public.areas for update to authenticated using (created_by = auth.uid());

drop policy if exists rocks_read on public.rocks;
create policy rocks_read on public.rocks for select to authenticated using (true);
drop policy if exists rocks_write on public.rocks;
create policy rocks_write on public.rocks for insert to authenticated with check (created_by = auth.uid());

drop policy if exists routes_read on public.routes;
create policy routes_read on public.routes for select to authenticated using (true);
drop policy if exists routes_write on public.routes;
create policy routes_write on public.routes for insert to authenticated with check (created_by = auth.uid());
drop policy if exists routes_update on public.routes;
create policy routes_update on public.routes for update to authenticated using (created_by = auth.uid());

-- ── Partner requests ────────────────────────────────────────────────────────
drop policy if exists pr_read on public.partner_requests;
create policy pr_read on public.partner_requests
  for select to authenticated using (true);
drop policy if exists pr_insert on public.partner_requests;
create policy pr_insert on public.partner_requests
  for insert to authenticated with check (author_id = auth.uid());
drop policy if exists pr_update on public.partner_requests;
create policy pr_update on public.partner_requests
  for update to authenticated using (author_id = auth.uid());
drop policy if exists pr_delete on public.partner_requests;
create policy pr_delete on public.partner_requests
  for delete to authenticated using (author_id = auth.uid());

-- ── Partner request participants ────────────────────────────────────────────
drop policy if exists prp_read on public.partner_request_participants;
create policy prp_read on public.partner_request_participants
  for select to authenticated using (
    user_id = auth.uid()
    or exists (select 1 from public.partner_requests r
               where r.id = request_id and r.author_id = auth.uid())
  );
drop policy if exists prp_insert on public.partner_request_participants;
create policy prp_insert on public.partner_request_participants
  for insert to authenticated with check (user_id = auth.uid());

-- ── Conversations ───────────────────────────────────────────────────────────
drop policy if exists conv_read on public.conversations;
create policy conv_read on public.conversations
  for select to authenticated
  using (public.is_conversation_participant(id, auth.uid()));
drop policy if exists conv_insert on public.conversations;
create policy conv_insert on public.conversations
  for insert to authenticated with check (created_by = auth.uid());

-- ── Conversation participants ───────────────────────────────────────────────
drop policy if exists cp_read on public.conversation_participants;
create policy cp_read on public.conversation_participants
  for select to authenticated
  using (public.is_conversation_participant(conversation_id, auth.uid()));
drop policy if exists cp_insert on public.conversation_participants;
create policy cp_insert on public.conversation_participants
  for insert to authenticated with check (true);
drop policy if exists cp_update on public.conversation_participants;
create policy cp_update on public.conversation_participants
  for update to authenticated using (user_id = auth.uid());

-- ── Messages ────────────────────────────────────────────────────────────────
drop policy if exists msg_read on public.messages;
create policy msg_read on public.messages
  for select to authenticated
  using (public.is_conversation_participant(conversation_id, auth.uid()));
drop policy if exists msg_insert on public.messages;
create policy msg_insert on public.messages
  for insert to authenticated
  with check (
    sender_id = auth.uid()
    and public.is_conversation_participant(conversation_id, auth.uid())
  );

-- ── Climbs ──────────────────────────────────────────────────────────────────
drop policy if exists climbs_read on public.climbs;
create policy climbs_read on public.climbs
  for select to authenticated using (true);
drop policy if exists climbs_insert on public.climbs;
create policy climbs_insert on public.climbs
  for insert to authenticated with check (logged_by = auth.uid());
drop policy if exists climbs_update on public.climbs;
create policy climbs_update on public.climbs
  for update to authenticated using (logged_by = auth.uid());

-- ── Climb participants ──────────────────────────────────────────────────────
drop policy if exists clp_read on public.climb_participants;
create policy clp_read on public.climb_participants
  for select to authenticated using (true);
-- the climb logger can tag participants; a user may add themselves
drop policy if exists clp_insert on public.climb_participants;
create policy clp_insert on public.climb_participants
  for insert to authenticated with check (
    user_id = auth.uid()
    or exists (select 1 from public.climbs c
               where c.id = climb_id and c.logged_by = auth.uid())
  );
-- a participant confirms their own row; the logger may manage rows
drop policy if exists clp_update on public.climb_participants;
create policy clp_update on public.climb_participants
  for update to authenticated using (
    user_id = auth.uid()
    or exists (select 1 from public.climbs c
               where c.id = climb_id and c.logged_by = auth.uid())
  );

-- ── Reviews ─────────────────────────────────────────────────────────────────
drop policy if exists reviews_read on public.reviews;
create policy reviews_read on public.reviews
  for select to authenticated using (true);
drop policy if exists reviews_insert on public.reviews;
create policy reviews_insert on public.reviews
  for insert to authenticated with check (reviewer_id = auth.uid());

-- ── Certifications ──────────────────────────────────────────────────────────
drop policy if exists certs_read on public.certifications;
create policy certs_read on public.certifications
  for select to authenticated using (true);
drop policy if exists certs_write on public.certifications;
create policy certs_write on public.certifications
  for insert to authenticated with check (user_id = auth.uid());
drop policy if exists certs_update on public.certifications;
create policy certs_update on public.certifications
  for update to authenticated using (user_id = auth.uid());

-- ── Notifications ───────────────────────────────────────────────────────────
drop policy if exists notif_read on public.notifications;
create policy notif_read on public.notifications
  for select to authenticated using (user_id = auth.uid());
drop policy if exists notif_update on public.notifications;
create policy notif_update on public.notifications
  for update to authenticated using (user_id = auth.uid());

-- ── Realtime publication for messaging ──────────────────────────────────────
do $$ begin
  alter publication supabase_realtime add table public.messages;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.notifications;
exception when duplicate_object then null; end $$;
