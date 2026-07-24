-- Do not roll back helpful/comment/message rows when notification insert fails.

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
  begin
    insert into public.notifications (user_id, type, actor_id, body, link)
    values (
      v_owner,
      'reaction',
      new.user_id,
      'marked your post as helpful',
      '/feed'
    );
  exception when others then
    raise warning 'notify_feed_helpful: %', sqlerrm;
  end;
  return new;
end;
$$;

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
  begin
    insert into public.notifications (user_id, type, actor_id, body, link)
    values (
      v_owner,
      'comment',
      new.author_id,
      'commented on your post',
      '/feed'
    );
  exception when others then
    raise warning 'notify_feed_comment: %', sqlerrm;
  end;
  return new;
end;
$$;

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

  begin
    insert into public.notifications (user_id, type, actor_id, body, link)
    values (
      v_peer,
      'message',
      new.sender_id,
      'sent you a message',
      '/messages/' || new.conversation_id
    );
  exception when others then
    raise warning 'notify_message_recipient: %', sqlerrm;
  end;
  return new;
end;
$$;
