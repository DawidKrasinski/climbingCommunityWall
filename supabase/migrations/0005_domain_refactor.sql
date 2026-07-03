-- ============================================================================
-- Domain refactor: climb_sessions, activities, tag_invites, route versions,
-- credentials rename, atlas rock enforcement.
-- Evolves climbs → climb_sessions (option B).
-- ============================================================================

-- ── Enums ───────────────────────────────────────────────────────────────────
do $$ begin
  create type tag_target_type as enum ('post', 'activity', 'session');
exception when duplicate_object then null; end $$;

do $$ begin
  create type tag_invite_status as enum ('pending', 'accepted', 'rejected');
exception when duplicate_object then null; end $$;

do $$ begin
  create type route_version_status as enum ('draft', 'pending', 'approved', 'rejected');
exception when duplicate_object then null; end $$;

do $$ begin
  create type credential_kind as enum (
    'course', 'achievement', 'safety_training', 'first_aid', 'external'
  );
exception when duplicate_object then null; end $$;

-- ── Evolve climbs → climb_sessions ──────────────────────────────────────────
alter table if exists public.climbs rename to climb_sessions;
alter table if exists public.climb_participants rename to session_participants;
alter table if exists public.session_participants rename column climb_id to session_id;

alter table public.climb_sessions
  add column if not exists rock_id uuid references public.rocks (id) on delete set null,
  add column if not exists post_id uuid references public.posts (id) on delete set null,
  add column if not exists media_urls jsonb not null default '[]'::jsonb;

-- ── Activities (structured sends within a session) ──────────────────────────
create table if not exists public.activities (
  id            uuid primary key default gen_random_uuid(),
  session_id    uuid not null references public.climb_sessions (id) on delete cascade,
  created_by    uuid not null references public.profiles (id) on delete cascade,
  route_id      uuid references public.routes (id) on delete set null,
  rock_id       uuid references public.rocks (id) on delete set null,
  climbing_type climbing_type,
  grade         text,
  difficulty    text,
  notes         text,
  created_at    timestamptz not null default now()
);
create index if not exists activities_session_idx on public.activities (session_id, created_at);

-- ── Tag invites (consent-based tagging) ─────────────────────────────────────
create table if not exists public.tag_invites (
  id             uuid primary key default gen_random_uuid(),
  target_type    tag_target_type not null,
  target_id      uuid not null,
  tagged_user_id uuid not null references public.profiles (id) on delete cascade,
  invited_by     uuid not null references public.profiles (id) on delete cascade,
  status         tag_invite_status not null default 'pending',
  created_at     timestamptz not null default now(),
  responded_at   timestamptz,
  unique (target_type, target_id, tagged_user_id)
);
create index if not exists tag_invites_user_idx on public.tag_invites (tagged_user_id, status, created_at desc);

-- ── Credentials (was certifications) ────────────────────────────────────────
alter table if exists public.certifications rename to credentials;
alter table public.credentials
  add column if not exists kind credential_kind not null default 'course';

-- ── Atlas: rocks with map pin + media ───────────────────────────────────────
alter table public.rocks
  add column if not exists latitude double precision,
  add column if not exists longitude double precision,
  add column if not exists image_urls jsonb not null default '[]'::jsonb;

do $$ begin
  alter table public.rocks add constraint rocks_lat_range
    check (latitude is null or (latitude between -90 and 90));
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.rocks add constraint rocks_lng_range
    check (longitude is null or (longitude between -180 and 180));
exception when duplicate_object then null; end $$;

-- Backfill one rock per area for orphan routes, then enforce rock_id
insert into public.rocks (id, area_id, name, description, latitude, longitude, verification)
select gen_random_uuid(), a.id,
       a.name || ' — main sector',
       'Auto-created during domain migration',
       a.latitude, a.longitude, 'community'
from public.areas a
where not exists (select 1 from public.rocks r where r.area_id = a.id);

update public.routes r
   set rock_id = (
     select rk.id from public.rocks rk
     where rk.area_id = r.area_id
     order by rk.created_at
     limit 1
   )
 where r.rock_id is null and r.area_id is not null;

alter table public.routes
  add column if not exists photo_url text,
  add column if not exists current_version_id uuid;

-- Route versions (drawing + moderation)
create table if not exists public.route_versions (
  id             uuid primary key default gen_random_uuid(),
  route_id       uuid not null references public.routes (id) on delete cascade,
  version_number integer not null check (version_number > 0),
  status         route_version_status not null default 'draft',
  created_by     uuid references public.profiles (id) on delete set null,
  photo_url      text not null,
  points         jsonb not null default '[]'::jsonb,  -- [{x,y}] normalized 0..1
  curve_path     text not null default '',
  created_at     timestamptz not null default now(),
  reviewed_by    uuid references public.profiles (id) on delete set null,
  reviewed_at    timestamptz,
  unique (route_id, version_number)
);
create index if not exists route_versions_route_idx on public.route_versions (route_id, version_number desc);

do $$ begin
  alter table public.routes
    add constraint routes_requires_rock check (rock_id is not null) not valid;
exception when duplicate_object then null; end $$;
alter table public.routes validate constraint routes_requires_rock;

-- ── Posts: link to session/activity, media; posts never affect trust ──────────
alter table public.posts
  add column if not exists session_id uuid references public.climb_sessions (id) on delete set null,
  add column if not exists activity_id uuid references public.activities (id) on delete set null,
  add column if not exists media_urls jsonb not null default '[]'::jsonb;

-- Training: description replaces notes semantics
alter table public.training_sessions rename column notes to description;

-- Events: rock + capacity
alter table public.events
  add column if not exists rock_id uuid references public.rocks (id) on delete set null,
  add column if not exists capacity integer check (capacity is null or capacity > 0);

-- Reviews: climb_id → session_id
do $$ begin
  alter table public.reviews rename column climb_id to session_id;
exception when undefined_column then null; end $$;

-- ── Session confirmation trigger (renamed) ──────────────────────────────────
create or replace function public.refresh_session_confirmation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_session uuid := coalesce(new.session_id, old.session_id);
  v_total int;
  v_confirmed int;
  v_is_confirmed boolean;
begin
  select count(*), count(*) filter (where confirmed)
    into v_total, v_confirmed
  from public.session_participants
  where session_id = v_session;

  v_is_confirmed := (v_total >= 2 and v_total = v_confirmed);

  update public.climb_sessions
     set confirmed = v_is_confirmed
   where id = v_session;

  perform public.recompute_trust_score(user_id)
  from public.session_participants
  where session_id = v_session;

  return null;
end;
$$;

drop trigger if exists climb_participants_confirm on public.session_participants;
drop trigger if exists session_participants_confirm on public.session_participants;
create trigger session_participants_confirm
  after insert or update or delete on public.session_participants
  for each row execute function public.refresh_session_confirmation();

-- Trust: confirmed sessions only; credentials table; posts excluded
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
  v_creds          int;
  v_age_days       numeric;
  v_score          numeric;
begin
  select count(*), coalesce(avg(r.rating), 0)
    into v_review_count, v_avg_rating
  from public.reviews r
  join public.profiles rp on rp.id = r.reviewer_id
  where r.reviewee_id = p_user and rp.banned = false;

  select count(distinct sp.session_id)
    into v_confirmed
  from public.session_participants sp
  join public.climb_sessions s on s.id = sp.session_id
  where sp.user_id = p_user and s.confirmed = true;

  select (select count(*) from public.routes where created_by = p_user)
       + (select count(*) from public.areas  where created_by = p_user)
       + (select count(*) from public.rocks  where created_by = p_user)
    into v_contributions;

  select count(*) into v_creds from public.credentials where user_id = p_user;

  select greatest(extract(epoch from (now() - created_at)) / 86400.0, 0)
    into v_age_days
  from public.profiles where id = p_user;

  v_score :=
      40 * (v_avg_rating / 5.0) * least(1.0, v_review_count / 10.0)
    + 25 * least(1.0, v_confirmed / 20.0)
    + 20 * least(1.0, v_contributions / 15.0)
    + 10 * least(1.0, v_creds / 3.0)
    +  5 * least(1.0, coalesce(v_age_days, 0) / 365.0);

  update public.profiles
     set trust_score = round(greatest(0, least(100, v_score)))
   where id = p_user;
end;
$$;

-- Review gating uses sessions
create or replace function public.enforce_review_gating()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ok boolean;
begin
  select exists (
    select 1
    from public.session_participants a
    join public.session_participants b on a.session_id = b.session_id
    join public.climb_sessions s on s.id = a.session_id
    where a.user_id = new.reviewer_id
      and b.user_id = new.reviewee_id
      and s.confirmed = true
  ) into v_ok;

  if not v_ok then
    raise exception 'Reviews require a mutually confirmed session together';
  end if;
  return new;
end;
$$;

-- Auto-create session when activity has tagged users (app-layer; helper optional)
-- Tag reject: notify logger
create or replace function public.on_tag_invite_responded()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'rejected' and old.status = 'pending' then
    insert into public.notifications (user_id, type, actor_id, body, link)
    values (
      new.invited_by,
      'tag_rejected',
      new.tagged_user_id,
      'declined your tag',
      '/notifications'
    );
  end if;
  if new.status = 'accepted' and old.status = 'pending' then
    if new.target_type = 'session' then
      insert into public.session_participants (session_id, user_id, confirmed)
      values (new.target_id, new.tagged_user_id, false)
      on conflict (session_id, user_id) do nothing;
    end if;
  end if;
  new.responded_at := now();
  return new;
end;
$$;

drop trigger if exists tag_invite_responded on public.tag_invites;
create trigger tag_invite_responded
  before update of status on public.tag_invites
  for each row execute function public.on_tag_invite_responded();

-- ── RLS: new + renamed tables ───────────────────────────────────────────────
alter table public.climb_sessions enable row level security;
alter table public.session_participants enable row level security;
alter table public.activities enable row level security;
alter table public.tag_invites enable row level security;
alter table public.route_versions enable row level security;
alter table public.credentials enable row level security;

drop policy if exists climbs_read on public.climb_sessions;
create policy sessions_read on public.climb_sessions for select to authenticated using (true);
drop policy if exists climbs_insert on public.climb_sessions;
create policy sessions_insert on public.climb_sessions for insert to authenticated
  with check (logged_by = auth.uid() and not public.is_banned(auth.uid()));
drop policy if exists climbs_update on public.climb_sessions;
create policy sessions_update on public.climb_sessions for update to authenticated
  using (logged_by = auth.uid());

drop policy if exists clp_read on public.session_participants;
create policy sp_read on public.session_participants for select to authenticated using (true);
drop policy if exists clp_insert on public.session_participants;
create policy sp_insert on public.session_participants for insert to authenticated with check (
  user_id = auth.uid()
  or exists (select 1 from public.climb_sessions s where s.id = session_id and s.logged_by = auth.uid())
);
drop policy if exists clp_update on public.session_participants;
create policy sp_update on public.session_participants for update to authenticated using (
  user_id = auth.uid()
  or exists (select 1 from public.climb_sessions s where s.id = session_id and s.logged_by = auth.uid())
);

drop policy if exists activities_read on public.activities;
create policy activities_read on public.activities for select to authenticated using (true);
drop policy if exists activities_insert on public.activities;
create policy activities_insert on public.activities for insert to authenticated
  with check (created_by = auth.uid() and not public.is_banned(auth.uid()));
drop policy if exists activities_update on public.activities;
create policy activities_update on public.activities for update to authenticated
  using (created_by = auth.uid());

drop policy if exists tag_invites_read on public.tag_invites;
create policy tag_invites_read on public.tag_invites for select to authenticated using (
  tagged_user_id = auth.uid() or invited_by = auth.uid()
);
drop policy if exists tag_invites_insert on public.tag_invites;
create policy tag_invites_insert on public.tag_invites for insert to authenticated
  with check (invited_by = auth.uid() and not public.is_banned(auth.uid()));
drop policy if exists tag_invites_update on public.tag_invites;
create policy tag_invites_update on public.tag_invites for update to authenticated
  using (tagged_user_id = auth.uid());

drop policy if exists route_versions_read on public.route_versions;
create policy route_versions_read on public.route_versions for select to authenticated using (true);
drop policy if exists route_versions_insert on public.route_versions;
create policy route_versions_insert on public.route_versions for insert to authenticated
  with check (created_by = auth.uid());
drop policy if exists route_versions_moderate on public.route_versions;
create policy route_versions_moderate on public.route_versions for update to authenticated
  using (public.is_moderator(auth.uid()) or created_by = auth.uid());

drop trigger if exists certs_recompute_trust on public.credentials;
create trigger credentials_recompute_trust
  after insert or update or delete on public.credentials
  for each row execute function public.on_cert_change();

drop policy if exists certs_read on public.credentials;
drop policy if exists credentials_read on public.credentials;
create policy credentials_read on public.credentials for select to authenticated using (true);
drop policy if exists certs_write on public.credentials;
create policy credentials_insert on public.credentials for insert to authenticated
  with check (user_id = auth.uid());
drop policy if exists certs_update on public.credentials;
create policy credentials_update on public.credentials for update to authenticated
  using (user_id = auth.uid() or public.is_moderator(auth.uid()));

-- Realtime
do $$ begin alter publication supabase_realtime add table public.climb_sessions; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.activities; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.tag_invites; exception when duplicate_object then null; end $$;
