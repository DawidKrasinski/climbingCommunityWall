-- Entity media columns + Supabase Storage bucket for uploads

alter table public.partner_requests
  add column if not exists media_urls jsonb not null default '[]'::jsonb;

alter table public.events
  add column if not exists media_urls jsonb not null default '[]'::jsonb;

alter table public.credentials
  add column if not exists media_urls jsonb not null default '[]'::jsonb;

alter table public.training_sessions
  add column if not exists media_urls jsonb not null default '[]'::jsonb;

-- Public media bucket (paths stored in DB, files in storage)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'media',
  'media',
  true,
  52428800,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm', 'video/quicktime']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Authenticated users can upload into their own folder prefix (path: kind/userId/file.ext)
drop policy if exists "media_insert_own" on storage.objects;
drop policy if exists "media_select_public" on storage.objects;
drop policy if exists "media_delete_own" on storage.objects;

create policy "media_insert_own"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'media'
    and (storage.foldername(name))[2] = auth.uid()::text
  );

create policy "media_select_public"
  on storage.objects for select to public
  using (bucket_id = 'media');

create policy "media_delete_own"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'media'
    and (storage.foldername(name))[2] = auth.uid()::text
  );
