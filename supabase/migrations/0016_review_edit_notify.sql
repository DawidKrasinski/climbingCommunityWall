-- Also notify reviewee when a review is edited (same alert as a new review).

create or replace function public.notify_review_received()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.reviewee_id = new.reviewer_id then
    return new;
  end if;

  if tg_op = 'UPDATE'
     and old.rating = new.rating
     and old.tags = new.tags
     and coalesce(old.comment, '') = coalesce(new.comment, '') then
    return new;
  end if;

  begin
    insert into public.notifications (user_id, type, actor_id, body, link)
    values (
      new.reviewee_id,
      'review',
      new.reviewer_id,
      'left you a review',
      '/profile/' || new.reviewee_id || '?tab=reviews'
    );
  exception when others then
    raise warning 'notify_review_received: %', sqlerrm;
  end;

  return new;
end;
$$;

drop trigger if exists reviews_notify on public.reviews;
create trigger reviews_notify
  after insert or update on public.reviews
  for each row execute function public.notify_review_received();
