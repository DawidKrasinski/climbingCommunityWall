-- ============================================================================
-- Climbing Wall Community — core schema
-- Focus: the partner loop (requests -> join -> messaging -> climb -> review)
-- Atlas/training/events tables are intentionally minimal stubs so that
-- relationships exist now and full UIs can be layered on later.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ── Enums ───────────────────────────────────────────────────────────────────
do $$ begin
  create type climbing_type as enum
    ('sport','boulder','trad','indoor','multipitch','alpine','ice');
exception when duplicate_object then null; end $$;

do $$ begin
  create type experience_level as enum
    ('beginner','intermediate','advanced','expert');
exception when duplicate_object then null; end $$;

do $$ begin
  create type request_status as enum ('open','closed','cancelled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type verification_status as enum ('unverified','community','verified');
exception when duplicate_object then null; end $$;

-- ── Profiles ────────────────────────────────────────────────────────────────
create table if not exists public.profiles (
  id                uuid primary key references auth.users (id) on delete cascade,
  name              text not null default 'Climber',
  avatar_color      text not null default 'linear-gradient(135deg,#f07030,#d95e20)',
  avatar_url        text,
  location          text,
  bio               text,
  grades            jsonb not null default '{}'::jsonb,   -- {sport,boulder,trad,...}
  experience_level  experience_level,
  verified          boolean not null default false,
  trust_score       integer not null default 0,
  preferred_language text not null default 'en',
  onboarded         boolean not null default false,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- ── Atlas stubs (areas / rocks / sectors / routes) ──────────────────────────
create table if not exists public.areas (
  id          uuid primary key default gen_random_uuid(),
  created_by  uuid references public.profiles (id) on delete set null,
  name        text not null,
  country     text,
  description text,
  latitude    double precision,
  longitude   double precision,
  types       climbing_type[] not null default '{}',
  verification verification_status not null default 'unverified',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.rocks (
  id          uuid primary key default gen_random_uuid(),
  area_id     uuid references public.areas (id) on delete cascade,
  created_by  uuid references public.profiles (id) on delete set null,
  name        text not null,
  description text,
  verification verification_status not null default 'unverified',
  created_at  timestamptz not null default now()
);

create table if not exists public.routes (
  id          uuid primary key default gen_random_uuid(),
  area_id     uuid references public.areas (id) on delete set null,
  rock_id     uuid references public.rocks (id) on delete set null,
  created_by  uuid references public.profiles (id) on delete set null,
  name        text not null,
  grade       text,
  length_m    integer,
  route_type  climbing_type,
  protection  text,
  description text,
  stars       integer check (stars between 0 and 5),
  verification verification_status not null default 'unverified',
  created_at  timestamptz not null default now()
);

-- ── Partner requests ────────────────────────────────────────────────────────
-- Only author_id is required; everything else is optional by design.
create table if not exists public.partner_requests (
  id               uuid primary key default gen_random_uuid(),
  author_id        uuid not null references public.profiles (id) on delete cascade,
  title            text,
  area_id          uuid references public.areas (id) on delete set null,
  location_text    text,
  climbing_type    climbing_type,
  grade_min        text,
  grade_max        text,
  experience_level experience_level,
  date             date,
  has_gear         boolean,
  group_size       integer check (group_size is null or group_size > 0),
  notes            text,
  status           request_status not null default 'open',
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index if not exists partner_requests_status_idx on public.partner_requests (status, created_at desc);
create index if not exists partner_requests_author_idx on public.partner_requests (author_id);

-- ── Conversations & messaging ───────────────────────────────────────────────
create table if not exists public.conversations (
  id                 uuid primary key default gen_random_uuid(),
  partner_request_id uuid references public.partner_requests (id) on delete set null,
  created_by         uuid references public.profiles (id) on delete set null,
  created_at         timestamptz not null default now()
);

create table if not exists public.conversation_participants (
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  user_id         uuid not null references public.profiles (id) on delete cascade,
  last_read_at    timestamptz,
  primary key (conversation_id, user_id)
);

create table if not exists public.messages (
  id              uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id       uuid not null references public.profiles (id) on delete cascade,
  body            text not null check (length(btrim(body)) > 0),
  created_at      timestamptz not null default now()
);
create index if not exists messages_conversation_idx on public.messages (conversation_id, created_at);

-- ── Partner request participants (join) ─────────────────────────────────────
create table if not exists public.partner_request_participants (
  id              uuid primary key default gen_random_uuid(),
  request_id      uuid not null references public.partner_requests (id) on delete cascade,
  user_id         uuid not null references public.profiles (id) on delete cascade,
  status          text not null default 'joined',  -- joined | accepted | declined
  conversation_id uuid references public.conversations (id) on delete set null,
  created_at      timestamptz not null default now(),
  unique (request_id, user_id)
);

-- ── Climbs & mutual confirmation ────────────────────────────────────────────
create table if not exists public.climbs (
  id            uuid primary key default gen_random_uuid(),
  logged_by     uuid not null references public.profiles (id) on delete cascade,
  title         text,
  area_id       uuid references public.areas (id) on delete set null,
  location_text text,
  route_id      uuid references public.routes (id) on delete set null,
  climbing_type climbing_type,
  grade         text,
  date          date not null default current_date,
  notes         text,
  confirmed     boolean not null default false, -- maintained by trigger
  created_at    timestamptz not null default now()
);

create table if not exists public.climb_participants (
  id           uuid primary key default gen_random_uuid(),
  climb_id     uuid not null references public.climbs (id) on delete cascade,
  user_id      uuid not null references public.profiles (id) on delete cascade,
  confirmed    boolean not null default false,
  confirmed_at timestamptz,
  created_at   timestamptz not null default now(),
  unique (climb_id, user_id)
);

-- ── Reviews (gated by a mutually-confirmed climb together) ──────────────────
create table if not exists public.reviews (
  id           uuid primary key default gen_random_uuid(),
  reviewer_id  uuid not null references public.profiles (id) on delete cascade,
  reviewee_id  uuid not null references public.profiles (id) on delete cascade,
  climb_id     uuid references public.climbs (id) on delete set null,
  rating       integer not null check (rating between 1 and 5),
  tags         text[] not null default '{}',
  comment      text,
  created_at   timestamptz not null default now(),
  check (reviewer_id <> reviewee_id),
  unique (reviewer_id, reviewee_id, climb_id)
);
create index if not exists reviews_reviewee_idx on public.reviews (reviewee_id, created_at desc);

-- ── Certifications ──────────────────────────────────────────────────────────
create table if not exists public.certifications (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles (id) on delete cascade,
  title        text not null,
  issuer       text,
  issued_on    date,
  verification verification_status not null default 'unverified',
  created_at   timestamptz not null default now()
);

-- ── Notifications (stub, drives the existing screen) ────────────────────────
create table if not exists public.notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  type       text not null, -- invite | message | review | confirm | reaction
  actor_id   uuid references public.profiles (id) on delete set null,
  body       text,
  link       text,
  read       boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_idx on public.notifications (user_id, read, created_at desc);
