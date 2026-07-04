-- Trust score = average review rating (0..5), stored as rating × 10.
-- Requires at least one non-banned review; 0 means no score yet.

create or replace function public.recompute_trust_score(p_user uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_review_count int;
  v_avg_rating   numeric;
  v_score        int;
begin
  select count(*), coalesce(avg(r.rating), 0)
    into v_review_count, v_avg_rating
  from public.reviews r
  join public.profiles rp on rp.id = r.reviewer_id
  where r.reviewee_id = p_user and rp.banned = false;

  if v_review_count < 1 then
    v_score := 0;
  else
    v_score := round(greatest(0, least(5, v_avg_rating)) * 10);
  end if;

  update public.profiles
     set trust_score = v_score
   where id = p_user;
end;
$$;

select public.recompute_trust_score(id) from public.profiles;
