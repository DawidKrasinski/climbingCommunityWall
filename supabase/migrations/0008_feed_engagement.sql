-- Feed engagement: helpful marks, comments, and related notifications.

create table if not exists public.feed_helpful (
  target_type text not null check (target_type in ('post', 'session', 'training', 'event')),
  target_id   uuid not null,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (target_type, target_id, user_id)
);

create table if not exists public.feed_comments (
  id          uuid primary key default gen_random_uuid(),
  target_type text not null check (target_type in ('post', 'session', 'training', 'event')),
  target_id   uuid not null,
  author_id   uuid not null references public.profiles (id) on delete cascade,
  body        text not null check (length(btrim(body)) > 0),
  created_at  timestamptz not null default now()
);
create index if not exists feed_comments_target_idx
  on public.feed_comments (target_type, target_id, created_at);

alter table public.feed_helpful enable row level security;
alter table public.feed_comments enable row level security;

drop policy if exists feed_helpful_read on public.feed_helpful;
create policy feed_helpful_read on public.feed_helpful
  for select to authenticated using (true);

drop policy if exists feed_helpful_write on public.feed_helpful;
create policy feed_helpful_write on public.feed_helpful
  for insert to authenticated with check (user_id = auth.uid() and not public.is_banned(auth.uid()));

drop policy if exists feed_helpful_delete on public.feed_helpful;
create policy feed_helpful_delete on public.feed_helpful
  for delete to authenticated using (user_id = auth.uid());

drop policy if exists feed_comments_read on public.feed_comments;
create policy feed_comments_read on public.feed_comments
  for select to authenticated using (true);

drop policy if exists feed_comments_insert on public.feed_comments;
create policy feed_comments_insert on public.feed_comments
  for insert to authenticated
  with check (author_id = auth.uid() and not public.is_banned(auth.uid()));

-- Resolve content owner for a feed target.
create or replace function public.feed_target_owner(p_type text, p_id uuid)
returns uuid
language sql
stable
set search_path = public
as $$
  select case p_type
    when 'post' then (select author_id from public.posts where id = p_id)
    when 'session' then (select logged_by from public.climb_sessions where id = p_id)
    when 'training' then (select user_id from public.training_sessions where id = p_id)
    when 'event' then (select organizer_id from public.events where id = p_id)
    else null
  end;
$$;

create or replace function public.notify_feed_helpful()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner uuid;
begin
  v_owner := public.feed_target_owner(new.target_type, new.target_id);
  if v_owner is null or v_owner = new.user_id then
    return new;
  end if;
  insert into public.notifications (user_id, type, actor_id, body, link)
  values (
    v_owner,
    'reaction',
    new.user_id,
    'marked your post as helpful',
    '/feed'
  );
  return new;
end;
$$;

drop trigger if exists feed_helpful_notify on public.feed_helpful;
create trigger feed_helpful_notify
  after insert on public.feed_helpful
  for each row execute function public.notify_feed_helpful();

create or replace function public.notify_feed_comment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner uuid;
begin
  v_owner := public.feed_target_owner(new.target_type, new.target_id);
  if v_owner is null or v_owner = new.author_id then
    return new;
  end if;
  insert into public.notifications (user_id, type, actor_id, body, link)
  values (
    v_owner,
    'comment',
    new.author_id,
    'commented on your post',
    '/feed'
  );
  return new;
end;
$$;

drop trigger if exists feed_comment_notify on public.feed_comments;
create trigger feed_comment_notify
  after insert on public.feed_comments
  for each row execute function public.notify_feed_comment();

-- Notify conversation partners on new messages.
create or replace function public.notify_message_recipient()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_peer uuid;
begin
  select cp.user_id into v_peer
  from public.conversation_participants cp
  where cp.conversation_id = new.conversation_id
    and cp.user_id <> new.sender_id
  limit 1;

  if v_peer is null then
    return new;
  end if;

  insert into public.notifications (user_id, type, actor_id, body, link)
  values (
    v_peer,
    'message',
    new.sender_id,
    'sent you a message',
    '/messages/' || new.conversation_id
  );
  return new;
end;
$$;

drop trigger if exists messages_notify on public.messages;
create trigger messages_notify
  after insert on public.messages
  for each row execute function public.notify_message_recipient();
