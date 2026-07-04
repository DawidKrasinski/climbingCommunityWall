-- Allow reviewers to update their own reviews (rating, tags, comment).

drop policy if exists reviews_update on public.reviews;
create policy reviews_update on public.reviews
  for update to authenticated
  using (reviewer_id = auth.uid() and not public.is_banned(auth.uid()))
  with check (reviewer_id = auth.uid() and not public.is_banned(auth.uid()));
