-- Direct messaging: open (or reuse) a 1:1 conversation with any user.
create or replace function public.get_or_create_direct_conversation(p_other_user uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_me uuid := auth.uid();
  v_conv uuid;
begin
  if v_me is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;
  if p_other_user is null or p_other_user = v_me then
    raise exception 'Invalid recipient' using errcode = '22023';
  end if;
  if public.is_banned(v_me) then
    raise exception 'Account is banned' using errcode = '42501';
  end if;
  if not exists (select 1 from public.profiles where id = p_other_user and banned = false) then
    raise exception 'User not found' using errcode = 'P0002';
  end if;
  if public.is_blocked_between(v_me, p_other_user) then
    raise exception 'Cannot message: blocked' using errcode = '42501';
  end if;

  -- Reuse any existing 1:1 thread between these two users.
  select c.id into v_conv
  from public.conversations c
  join public.conversation_participants p1 on p1.conversation_id = c.id and p1.user_id = v_me
  join public.conversation_participants p2 on p2.conversation_id = c.id and p2.user_id = p_other_user
  limit 1;

  if v_conv is null then
    insert into public.conversations (created_by)
    values (v_me)
    returning id into v_conv;

    insert into public.conversation_participants (conversation_id, user_id)
    values (v_conv, v_me), (v_conv, p_other_user)
    on conflict do nothing;
  end if;

  return v_conv;
end;
$$;

grant execute on function public.get_or_create_direct_conversation(uuid) to authenticated;
