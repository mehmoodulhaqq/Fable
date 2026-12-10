-- Stage 6: character image storage.
-- Memory and gallery media extend this migration in their own stages.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'character-images',
  'character-images',
  true,
  5242880,
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "character_images_are_publicly_readable"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'character-images');

create policy "users_upload_own_character_images"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'character-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "users_update_own_character_images"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'character-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'character-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "users_delete_own_character_images"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'character-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
