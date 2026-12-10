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

-- Stage 9: memories (preferences, events, fictional shared backstory).

create table public.memories (
  id uuid primary key default gen_random_uuid(),
  character_id uuid not null references public.characters (id) on delete cascade,
  user_id uuid references public.profiles (id) on delete set null,
  kind text not null check (kind in ('preference', 'event', 'backstory')),
  content text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint memories_content_length
    check (char_length(content) <= 4000)
);

alter table public.memories enable row level security;

create trigger memories_set_updated_at
  before update on public.memories
  for each row
  execute function public.set_updated_at();

create index memories_character_idx
  on public.memories (character_id);

create policy "memories_are_readable"
  on public.memories
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.characters
      where characters.id = public.memories.character_id
        and (
          characters.visibility = 'public'
          or characters.creator_id = (select auth.uid())
        )
    )
  );

create policy "users_add_own_memories"
  on public.memories
  for insert
  to authenticated
  with check (user_id = (select auth.uid()));

create policy "users_delete_own_memories"
  on public.memories
  for delete
  to authenticated
  using (user_id = (select auth.uid()));

grant select on table public.memories to anon, authenticated;
revoke all on table public.memories from anon;

-- Stage 12: gallery items for saved character images.

create table public.gallery_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  image_url text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.gallery_items enable row level security;

create trigger gallery_items_set_updated_at
  before update on public.gallery_items
  for each row
  execute function public.set_updated_at();

create index gallery_items_user_idx
  on public.gallery_items (user_id);

create policy "gallery_items_are_private"
  on public.gallery_items
  for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "users_add_own_gallery_items"
  on public.gallery_items
  for insert
  to authenticated
  with check (user_id = (select auth.uid()));

create policy "users_delete_own_gallery_items"
  on public.gallery_items
  for delete
  to authenticated
  using (user_id = (select auth.uid()));

grant select on table public.gallery_items to authenticated;
revoke all on table public.gallery_items from anon;
