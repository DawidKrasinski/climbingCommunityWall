-- ============================================================================
-- Functions & triggers
-- ============================================================================

-- ── Auto-create a profile row when a new auth user signs up ─────────────────
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, name, preferred_language)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'name', ''), split_part(new.email, '@', 1)),
    coalesce(nullif(new.raw_user_meta_data ->> 'preferred_language', ''), 'en')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ── Generic updated_at maintenance ──────────────────────────────────────────
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

drop trigger if exists partner_requests_touch on public.partner_requests;
create trigger partner_requests_touch before update on public.partner_requests
  for each row execute function public.touch_updated_at();

-- ── Climb confirmation: a climb is "confirmed" when it has >= 2 participants
--    and every participant has confirmed = true. Maintained automatically. ───
create or replace function public.refresh_climb_confirmation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_climb uuid := coalesce(new.climb_id, old.climb_id);
  v_total int;
  v_confirmed int;
  v_is_confirmed boolean;
begin
  select count(*), count(*) filter (where confirmed)
    into v_total, v_confirmed
  from public.climb_participants
  where climb_id = v_climb;

  v_is_confirmed := (v_total >= 2 and v_total = v_confirmed);

  update public.climbs
     set confirmed = v_is_confirmed
   where id = v_climb;

  -- recompute trust for every participant of this climb
  perform public.recompute_trust_score(user_id)
  from public.climb_participants
  where climb_id = v_climb;

  return null;
end;
$$;

drop trigger if exists climb_participants_confirm on public.climb_participants;
create trigger climb_participants_confirm
  after insert or update or delete on public.climb_participants
  for each row execute function public.refresh_climb_confirmation();

-- ── Trust score ─────────────────────────────────────────────────────────────
-- Documented weighted formula (0..100). Weights are intentionally simple and
-- tunable. Mirrored in src/lib/trust.ts for client-side previews.
--   reviews        40  -> quality (avg rating) * coverage (count, saturates @10)
--   confirmed climbs 25 -> count, saturates @ 20
--   contributions  20  -> routes + areas authored, saturates @ 15
--   certifications 10  -> count, saturates @ 3
--   account age     5  -> days, saturates @ 365
create or replace function public.recompute_trust_score(p_user uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_review_count   int;
  v_avg_rating     numeric;
  v_confirmed      int;
  v_contributions  int;
  v_certs          int;
  v_age_days       numeric;
  v_score          numeric;
begin
  select count(*), coalesce(avg(rating), 0)
    into v_review_count, v_avg_rating
  from public.reviews where reviewee_id = p_user;

  select count(distinct cp.climb_id)
    into v_confirmed
  from public.climb_participants cp
  join public.climbs c on c.id = cp.climb_id
  where cp.user_id = p_user and c.confirmed = true;

  select (select count(*) from public.routes where created_by = p_user)
       + (select count(*) from public.areas  where created_by = p_user)
    into v_contributions;

  select count(*) into v_certs from public.certifications where user_id = p_user;

  select greatest(extract(epoch from (now() - created_at)) / 86400.0, 0)
    into v_age_days
  from public.profiles where id = p_user;

  v_score :=
      40 * (v_avg_rating / 5.0) * least(1.0, v_review_count / 10.0)
    + 25 * least(1.0, v_confirmed / 20.0)
    + 20 * least(1.0, v_contributions / 15.0)
    + 10 * least(1.0, v_certs / 3.0)
    +  5 * least(1.0, coalesce(v_age_days, 0) / 365.0);

  update public.profiles
     set trust_score = round(greatest(0, least(100, v_score)))
   where id = p_user;
end;
$$;

-- Recompute trust when reviews change
create or replace function public.on_review_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.recompute_trust_score(coalesce(new.reviewee_id, old.reviewee_id));
  return null;
end;
$$;

drop trigger if exists reviews_recompute_trust on public.reviews;
create trigger reviews_recompute_trust
  after insert or update or delete on public.reviews
  for each row execute function public.on_review_change();

-- Recompute trust when certifications change
create or replace function public.on_cert_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.recompute_trust_score(coalesce(new.user_id, old.user_id));
  return null;
end;
$$;

drop trigger if exists certs_recompute_trust on public.certifications;
create trigger certs_recompute_trust
  after insert or update or delete on public.certifications
  for each row execute function public.on_cert_change();

-- ── Review gating: reviewer & reviewee must share a confirmed climb ─────────
create or replace function public.enforce_review_gating()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ok boolean;
begin
  select exists (
    select 1
    from public.climb_participants a
    join public.climb_participants b
      on a.climb_id = b.climb_id
    join public.climbs c on c.id = a.climb_id
    where a.user_id = new.reviewer_id
      and b.user_id = new.reviewee_id
      and c.confirmed = true
  ) into v_ok;

  if not v_ok then
    raise exception 'Reviews require a mutually confirmed climb together';
  end if;
  return new;
end;
$$;

drop trigger if exists reviews_gating on public.reviews;
create trigger reviews_gating
  before insert on public.reviews
  for each row execute function public.enforce_review_gating();

-- ── Helper: open (or reuse) a conversation for a partner request join ───────
-- Returns the conversation id between the joining user and the request author.
create or replace function public.join_partner_request(p_request uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_author uuid;
  v_me uuid := auth.uid();
  v_conv uuid;
begin
  if v_me is null then
    raise exception 'Not authenticated';
  end if;

  select author_id into v_author from public.partner_requests where id = p_request;
  if v_author is null then
    raise exception 'Request not found';
  end if;
  if v_author = v_me then
    raise exception 'Cannot join your own request';
  end if;

  -- reuse an existing conversation for this request between these two users
  select c.id into v_conv
  from public.conversations c
  join public.conversation_participants p1 on p1.conversation_id = c.id and p1.user_id = v_me
  join public.conversation_participants p2 on p2.conversation_id = c.id and p2.user_id = v_author
  where c.partner_request_id = p_request
  limit 1;

  if v_conv is null then
    insert into public.conversations (partner_request_id, created_by)
    values (p_request, v_me)
    returning id into v_conv;

    insert into public.conversation_participants (conversation_id, user_id)
    values (v_conv, v_me), (v_conv, v_author)
    on conflict do nothing;
  end if;

  insert into public.partner_request_participants (request_id, user_id, conversation_id)
  values (p_request, v_me, v_conv)
  on conflict (request_id, user_id)
    do update set conversation_id = excluded.conversation_id;

  insert into public.notifications (user_id, type, actor_id, body, link)
  values (v_author, 'invite', v_me, 'joined your partner request', '/messages/' || v_conv);

  return v_conv;
end;
$$;
