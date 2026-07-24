-- Partner groups: one group chat per request, 1:1 application chats, accept/decline flow.

-- ── Schema extensions ───────────────────────────────────────────────────────
alter table public.conversations
  add column if not exists kind text not null default 'direct'
  check (kind in ('direct', 'partner_application', 'partner_group'));

alter table public.partner_requests
  add column if not exists group_conversation_id uuid references public.conversations (id) on delete set null;

create unique index if not exists conversations_partner_group_uidx
  on public.conversations (partner_request_id)
  where kind = 'partner_group' and partner_request_id is not null;

-- ── Provision group chat when a request is published ────────────────────────
create or replace function public.ensure_partner_request_group(p_request uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_author uuid;
  v_group uuid;
begin
  select group_conversation_id, author_id
    into v_group, v_author
  from public.partner_requests
  where id = p_request;

  if v_author is null then
    raise exception 'Request not found' using errcode = 'P0002';
  end if;

  if v_group is not null then
    return v_group;
  end if;

  insert into public.conversations (partner_request_id, created_by, kind)
  values (p_request, v_author, 'partner_group')
  returning id into v_group;

  update public.partner_requests
  set group_conversation_id = v_group
  where id = p_request;

  insert into public.conversation_participants (conversation_id, user_id)
  values (v_group, v_author)
  on conflict do nothing;

  return v_group;
end;
$$;

create or replace function public.trg_partner_request_group()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.ensure_partner_request_group(NEW.id);
  return NEW;
end;
$$;

drop trigger if exists partner_request_group on public.partner_requests;
create trigger partner_request_group
  after insert on public.partner_requests
  for each row execute function public.trg_partner_request_group();

-- Backfill group chats for existing requests.
do $$
declare
  r record;
begin
  for r in select id from public.partner_requests where group_conversation_id is null loop
    perform public.ensure_partner_request_group(r.id);
  end loop;
end $$;

-- Mark legacy partner-linked threads as application chats.
update public.conversations
set kind = 'partner_application'
where partner_request_id is not null
  and kind = 'direct';

-- Migrate legacy participants: joined -> accepted and add to group.
update public.partner_request_participants
set status = 'accepted'
where status = 'joined';

insert into public.conversation_participants (conversation_id, user_id)
select pr.group_conversation_id, p.user_id
from public.partner_request_participants p
join public.partner_requests pr on pr.id = p.request_id
where p.status = 'accepted'
  and pr.group_conversation_id is not null
on conflict do nothing;

-- ── Join: open a pending 1:1 application chat ───────────────────────────────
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
  v_part_status text;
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

  perform public.ensure_partner_request_group(p_request);

  select status into v_part_status
  from public.partner_request_participants
  where request_id = p_request and user_id = v_me;

  if v_part_status = 'accepted' then
    select group_conversation_id into v_conv
    from public.partner_requests where id = p_request;
    return v_conv;
  end if;

  -- reuse existing application conversation for this request + joiner
  select c.id into v_conv
  from public.conversations c
  join public.conversation_participants p1 on p1.conversation_id = c.id and p1.user_id = v_me
  join public.conversation_participants p2 on p2.conversation_id = c.id and p2.user_id = v_author
  where c.partner_request_id = p_request
    and c.kind = 'partner_application'
  limit 1;

  if v_conv is null then
    insert into public.conversations (partner_request_id, created_by, kind)
    values (p_request, v_me, 'partner_application')
    returning id into v_conv;

    insert into public.conversation_participants (conversation_id, user_id)
    values (v_conv, v_me), (v_conv, v_author)
    on conflict do nothing;
  end if;

  insert into public.partner_request_participants (request_id, user_id, conversation_id, status)
  values (p_request, v_me, v_conv, 'pending')
  on conflict (request_id, user_id)
    do update set
      conversation_id = excluded.conversation_id,
      status = 'pending';

  insert into public.notifications (user_id, type, actor_id, body, link)
  values (v_author, 'invite', v_me, 'joined your partner request', '/messages/' || v_conv);

  return v_conv;
end;
$$;

-- ── Author accepts or declines a joiner ─────────────────────────────────────
create or replace function public.respond_partner_join(
  p_request uuid,
  p_user uuid,
  p_accept boolean
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_author uuid;
  v_group uuid;
  v_status text;
  v_me uuid := auth.uid();
begin
  if v_me is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;

  select author_id, group_conversation_id
    into v_author, v_group
  from public.partner_requests
  where id = p_request;

  if v_author is null then
    raise exception 'Request not found' using errcode = 'P0002';
  end if;
  if v_me <> v_author then
    raise exception 'Only the request author can respond' using errcode = '42501';
  end if;

  select status into v_status
  from public.partner_request_participants
  where request_id = p_request and user_id = p_user;

  if v_status is null then
    raise exception 'Participant not found' using errcode = 'P0002';
  end if;
  if v_status <> 'pending' then
    raise exception 'Participant is not pending' using errcode = '22023';
  end if;

  v_group := public.ensure_partner_request_group(p_request);

  if p_accept then
    update public.partner_request_participants
    set status = 'accepted'
    where request_id = p_request and user_id = p_user;

    insert into public.conversation_participants (conversation_id, user_id)
    values (v_group, p_user)
    on conflict do nothing;

    insert into public.notifications (user_id, type, actor_id, body, link)
    values (p_user, 'invite', v_me, 'added you to the partner group', '/messages/' || v_group);

    return v_group;
  end if;

  update public.partner_request_participants
  set status = 'declined'
  where request_id = p_request and user_id = p_user;

  return null;
end;
$$;

grant execute on function public.ensure_partner_request_group(uuid) to authenticated;
grant execute on function public.respond_partner_join(uuid, uuid, boolean) to authenticated;
