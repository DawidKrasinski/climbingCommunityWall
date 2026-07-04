-- Store feed item title on engagement notifications for richer alerts.

alter table public.notifications
  add column if not exists target_label text;

create or replace function public.feed_target_label(p_type text, p_id uuid)
returns text
language sql
stable
set search_path = public
as $$
  select nullif(
    case p_type
      when 'post' then (
        select left(btrim(content), 80)
        from public.posts
        where id = p_id
      )
      when 'session' then (
        select coalesce(
          nullif(btrim(title), ''),
          nullif(btrim(notes), ''),
          nullif(btrim(location_text), '')
        )
        from public.climb_sessions
        where id = p_id
      )
      when 'training' then (
        select btrim(title)
        from public.training_sessions
        where id = p_id
      )
      when 'event' then (
        select btrim(title)
        from public.events
        where id = p_id
      )
      else null
    end,
    ''
  );
$$;

create or replace function public.notify_feed_helpful()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner uuid;
  v_label text;
begin
  v_owner := public.feed_target_owner(new.target_type, new.target_id);
  if v_owner is null or v_owner = new.user_id then
    return new;
  end if;
  v_label := public.feed_target_label(new.target_type, new.target_id);
  begin
    insert into public.notifications (user_id, type, actor_id, body, link, target_label)
    values (
      v_owner,
      'reaction',
      new.user_id,
      'marked your post as helpful',
      '/feed/' || new.target_type || '/' || new.target_id,
      v_label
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
  v_label text;
begin
  v_owner := public.feed_target_owner(new.target_type, new.target_id);
  if v_owner is null or v_owner = new.author_id then
    return new;
  end if;
  v_label := public.feed_target_label(new.target_type, new.target_id);
  begin
    insert into public.notifications (user_id, type, actor_id, body, link, target_label)
    values (
      v_owner,
      'comment',
      new.author_id,
      'commented on your post',
      '/feed/' || new.target_type || '/' || new.target_id,
      v_label
    );
  exception when others then
    raise warning 'notify_feed_comment: %', sqlerrm;
  end;
  return new;
end;
$$;
