-- Deep-link helpful/comment notifications to the exact feed item.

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
      '/feed/' || new.target_type || '/' || new.target_id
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
      '/feed/' || new.target_type || '/' || new.target_id
    );
  exception when others then
    raise warning 'notify_feed_comment: %', sqlerrm;
  end;
  return new;
end;
$$;
