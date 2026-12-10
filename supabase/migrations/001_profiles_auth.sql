-- Stage 2: profiles and auth wiring.
-- One profile per Supabase auth user; guest data stays local until account creation.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  username text,
  description text,
  avatar_url text,
  interests text[] not null default '{}',
  onboarding_completed boolean not null default false,
  followers_count integer not null default 0,
  following_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_display_name_length
    check (char_length(display_name) <= 40),
  constraint profiles_username_format
    check (username is null or username ~ '^[a-z0-9_]{3,24}$'),
  constraint profiles_description_length
    check (description is null or char_length(description) <= 300)
);

alter table public.profiles enable row level security;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row
  execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(
      nullif(new.raw_user_meta_data ->> 'full_name', ''),
      nullif(new.raw_user_meta_data ->> 'name', ''),
      ''
    ),
    coalesce(
      nullif(new.raw_user_meta_data ->> 'avatar_url', ''),
      nullif(new.raw_user_meta_data ->> 'picture', '')
    )
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

create index profiles_followers_idx on public.profiles (followers_count desc);
create index profiles_following_idx on public.profiles (following_count desc);

-- Gallery private bucket for Imagine/saved images
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'gallery-private',
  'gallery-private',
  false,
  5242880,
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "gallery_images_are_private"
  on storage.objects
  for select
  to authenticated
  using (bucket_id = 'gallery-private');

create policy "users_upload_own_gallery_images"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'gallery-private'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "users_update_own_gallery_images"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'gallery-private'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'gallery-private'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "users_delete_own_gallery_images"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'gallery-private'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

