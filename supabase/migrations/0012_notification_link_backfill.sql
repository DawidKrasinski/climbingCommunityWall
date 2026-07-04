-- Backfill stale /feed links on engagement notifications and store target_label where missing.

update public.notifications n
set
  link = '/feed/' || fh.target_type || '/' || fh.target_id,
  target_label = coalesce(n.target_label, public.feed_target_label(fh.target_type, fh.target_id))
from public.feed_helpful fh
where n.type = 'reaction'
  and n.link = '/feed'
  and n.actor_id = fh.user_id
  and public.feed_target_owner(fh.target_type, fh.target_id) = n.user_id
  and n.created_at between fh.created_at - interval '5 seconds' and fh.created_at + interval '5 seconds';

update public.notifications n
set
  link = '/feed/' || fc.target_type || '/' || fc.target_id,
  target_label = coalesce(n.target_label, public.feed_target_label(fc.target_type, fc.target_id))
from public.feed_comments fc
where n.type = 'comment'
  and n.link = '/feed'
  and n.actor_id = fc.author_id
  and public.feed_target_owner(fc.target_type, fc.target_id) = n.user_id
  and n.created_at between fc.created_at - interval '5 seconds' and fc.created_at + interval '5 seconds';
