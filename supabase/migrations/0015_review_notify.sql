-- Notify reviewee when someone leaves or edits a review.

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
  after insert on public.reviews
  for each row execute function public.notify_review_received();
