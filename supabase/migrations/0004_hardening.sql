-- ============================================================================
-- Hardening migration: moderation (roles/bans/flags), blocks, request expiry,
-- message soft-delete, atlas integrity, and new content tables.
-- Safe to re-run (idempotent guards throughout).
-- ============================================================================

-- ── Moderation columns on profiles ──────────────────────────────────────────
alter table public.profiles add column if not exists role text not null default 'user';
alter table public.profiles add column if not exists banned boolean not null default false;
alter table public.profiles add column if not exists flagged boolean not null default false;

do $$ begin
  alter table public.profiles
    add constraint profiles_role_check check (role in ('user','moderator','admin'));
exception when duplicate_object then null; end $$;

create or replace function public.is_banned(p_user uuid)
returns boolean language sql security definer set search_path = public stable as $$
  select coalesce((select banned from public.profiles where id = p_user), false);
$$;

create or replace function public.is_moderator(p_user uuid)
returns boolean language sql security definer set search_path = public stable as $$
  select coalesce((select role in ('moderator','admin') from public.profiles where id = p_user), false);
$$;

-- ── Blocks ──────────────────────────────────────────────────────────────────
create table if not exists public.blocks (
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
alter table public.blocks enable row level security;

drop policy if exists blocks_read on public.blocks;
create policy blocks_read on public.blocks
  for select to authenticated using (blocker_id = auth.uid() or blocked_id = auth.uid());
drop policy if exists blocks_write on public.blocks;
create policy blocks_write on public.blocks
  for insert to authenticated with check (blocker_id = auth.uid());
drop policy if exists blocks_delete on public.blocks;
create policy blocks_delete on public.blocks
  for delete to authenticated using (blocker_id = auth.uid());

create or replace function public.is_blocked_between(a uuid, b uuid)
returns boolean language sql security definer set search_path = public stable as $$
  select exists (
    select 1 from public.blocks
    where (blocker_id = a and blocked_id = b)
       or (blocker_id = b and blocked_id = a)
  );
$$;

-- ── Reports (flagging content/users for moderation) ─────────────────────────
create table if not exists public.reports (
  id          uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  target_type text not null check (target_type in ('user','partner_request','message','route','area','climb','review')),
  target_id   uuid not null,
  reason      text,
  status      text not null default 'open' check (status in ('open','reviewing','resolved','dismissed')),
  created_at  timestamptz not null default now(),
  unique (reporter_id, target_type, target_id)
);
alter table public.reports enable row level security;

drop policy if exists reports_insert on public.reports;
create policy reports_insert on public.reports
  for insert to authenticated with check (reporter_id = auth.uid());
drop policy if exists reports_read on public.reports;
create policy reports_read on public.reports
  for select to authenticated using (reporter_id = auth.uid() or public.is_moderator(auth.uid()));
drop policy if exists reports_moderate on public.reports;
create policy reports_moderate on public.reports
  for update to authenticated using (public.is_moderator(auth.uid()));

-- ── Message soft-delete + idempotency key (dedupes double-click / retries) ──
alter table public.messages add column if not exists deleted_at timestamptz;
alter table public.messages add column if not exists client_id uuid;
create unique index if not exists messages_client_id_unique
  on public.messages (conversation_id, client_id) where client_id is not null;

drop policy if exists msg_update on public.messages;
create policy msg_update on public.messages
  for update to authenticated using (sender_id = auth.uid()) with check (sender_id = auth.uid());

-- Block-aware, ban-aware message insert.
drop policy if exists msg_insert on public.messages;
create policy msg_insert on public.messages
  for insert to authenticated
  with check (
    sender_id = auth.uid()
    and not public.is_banned(auth.uid())
    and public.is_conversation_participant(conversation_id, auth.uid())
    and not exists (
      select 1
      from public.conversation_participants cp
      where cp.conversation_id = messages.conversation_id
        and cp.user_id <> auth.uid()
        and public.is_blocked_between(auth.uid(), cp.user_id)
    )
  );

-- ── Ban enforcement on content creation ─────────────────────────────────────
drop policy if exists pr_insert on public.partner_requests;
create policy pr_insert on public.partner_requests
  for insert to authenticated
  with check (author_id = auth.uid() and not public.is_banned(auth.uid()));

drop policy if exists reviews_insert on public.reviews;
create policy reviews_insert on public.reviews
  for insert to authenticated
  with check (reviewer_id = auth.uid() and not public.is_banned(auth.uid()));

drop policy if exists climbs_insert on public.climbs;
create policy climbs_insert on public.climbs
  for insert to authenticated
  with check (logged_by = auth.uid() and not public.is_banned(auth.uid()));

-- ── Atlas integrity ─────────────────────────────────────────────────────────
-- A route must belong to an area (no orphans). Existing rows already have one.
do $$ begin
  alter table public.routes
    add constraint routes_requires_area check (area_id is not null) not valid;
exception when duplicate_object then null; end $$;

-- Prevent duplicate route names within the same area (case-insensitive).
create unique index if not exists routes_area_name_unique
  on public.routes (area_id, lower(name));

-- Latitude/longitude sanity on areas.
do $$ begin
  alter table public.areas add constraint areas_lat_range
    check (latitude is null or (latitude between -90 and 90));
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.areas add constraint areas_lng_range
    check (longitude is null or (longitude between -180 and 180));
exception when duplicate_object then null; end $$;

-- ── New content tables (posts / training / events) ──────────────────────────
create table if not exists public.posts (
  id            uuid primary key default gen_random_uuid(),
  author_id     uuid not null references public.profiles (id) on delete cascade,
  content       text not null check (length(btrim(content)) > 0),
  location_text text,
  grade         text,
  created_at    timestamptz not null default now()
);
alter table public.posts enable row level security;
drop policy if exists posts_read on public.posts;
create policy posts_read on public.posts for select to authenticated using (true);
drop policy if exists posts_insert on public.posts;
create policy posts_insert on public.posts for insert to authenticated
  with check (author_id = auth.uid() and not public.is_banned(auth.uid()));

create table if not exists public.training_sessions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  title      text not null,
  category   text not null check (category in ('strength','endurance','mobility','technique','hangboard','campus')),
  date       date not null,
  notes      text,
  created_at timestamptz not null default now()
);
alter table public.training_sessions enable row level security;
drop policy if exists training_read on public.training_sessions;
create policy training_read on public.training_sessions for select to authenticated using (true);
drop policy if exists training_insert on public.training_sessions;
create policy training_insert on public.training_sessions for insert to authenticated
  with check (user_id = auth.uid());

create table if not exists public.events (
  id            uuid primary key default gen_random_uuid(),
  organizer_id  uuid not null references public.profiles (id) on delete cascade,
  title         text not null,
  kind          text not null check (kind in ('trip','indoor','competition','meetup','workshop')),
  area_id       uuid references public.areas (id) on delete set null,
  location_text text,
  date          date not null,
  description   text,
  created_at    timestamptz not null default now()
);
alter table public.events enable row level security;
drop policy if exists events_read on public.events;
create policy events_read on public.events for select to authenticated using (true);
drop policy if exists events_insert on public.events;
create policy events_insert on public.events for insert to authenticated
  with check (organizer_id = auth.uid() and not public.is_banned(auth.uid()));

-- ── Trust: exclude reviews authored by banned users ─────────────────────────
create or replace function public.recompute_trust_score(p_user uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_review_count   int;
  v_avg_rating     numeric;
  v_confirmed      int;
  v_contributions  int;
  v_certs          int;
  v_age_days       numeric;
  v_score          numeric;
begin
  select count(*), coalesce(avg(r.rating), 0)
    into v_review_count, v_avg_rating
  from public.reviews r
  join public.profiles rp on rp.id = r.reviewer_id
  where r.reviewee_id = p_user and rp.banned = false;

  select count(distinct cp.climb_id)
    into v_confirmed
  from public.climb_participants cp
  join public.climbs c on c.id = cp.climb_id
  where cp.user_id = p_user and c.confirmed = true;

  select (select count(*) from public.routes where created_by = p_user)
       + (select count(*) from public.areas  where created_by = p_user)
    into v_contributions;

  select count(*) into v_certs from public.certifications where user_id = p_user;

  select greatest(extract(epoch from (now() - created_at)) / 86400.0, 0)
    into v_age_days
  from public.profiles where id = p_user;

  v_score :=
      40 * (v_avg_rating / 5.0) * least(1.0, v_review_count / 10.0)
    + 25 * least(1.0, v_confirmed / 20.0)
    + 20 * least(1.0, v_contributions / 15.0)
    + 10 * least(1.0, v_certs / 3.0)
    +  5 * least(1.0, coalesce(v_age_days, 0) / 365.0);

  update public.profiles
     set trust_score = round(greatest(0, least(100, v_score)))
   where id = p_user;
end;
$$;

-- ── join_partner_request: status, expiry, ban & block aware ─────────────────
create or replace function public.join_partner_request(p_request uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_author uuid;
  v_status request_status;
  v_date date;
  v_me uuid := auth.uid();
  v_conv uuid;
begin
  if v_me is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;
  if public.is_banned(v_me) then
    raise exception 'Account is banned' using errcode = '42501';
  end if;

  select author_id, status, date
    into v_author, v_status, v_date
  from public.partner_requests where id = p_request;

  if v_author is null then
    raise exception 'Request not found' using errcode = 'P0002';
  end if;
  if public.is_banned(v_author) then
    raise exception 'Request author is unavailable' using errcode = '42501';
  end if;
  if v_author = v_me then
    raise exception 'Cannot join your own request' using errcode = '22023';
  end if;
  if v_status <> 'open' then
    raise exception 'Request is no longer open' using errcode = '22023';
  end if;
  if v_date is not null and v_date < current_date then
    raise exception 'Request has expired' using errcode = '22023';
  end if;
  if public.is_blocked_between(v_me, v_author) then
    raise exception 'Cannot join: blocked' using errcode = '42501';
  end if;

  -- reuse existing conversation for this request between these two users
  select c.id into v_conv
  from public.conversations c
  join public.conversation_participants p1 on p1.conversation_id = c.id and p1.user_id = v_me
  join public.conversation_participants p2 on p2.conversation_id = c.id and p2.user_id = v_author
  where c.partner_request_id = p_request
  limit 1;

  if v_conv is null then
    insert into public.conversations (partner_request_id, created_by)
    values (p_request, v_me)
    returning id into v_conv;

    insert into public.conversation_participants (conversation_id, user_id)
    values (v_conv, v_me), (v_conv, v_author)
    on conflict do nothing;
  end if;

  insert into public.partner_request_participants (request_id, user_id, conversation_id)
  values (p_request, v_me, v_conv)
  on conflict (request_id, user_id)
    do update set conversation_id = excluded.conversation_id;

  insert into public.notifications (user_id, type, actor_id, body, link)
  values (v_author, 'invite', v_me, 'joined your partner request', '/messages/' || v_conv);

  return v_conv;
end;
$$;

-- Realtime for new tables that drive live UI.
do $$ begin alter publication supabase_realtime add table public.posts; exception when duplicate_object then null; end $$;
