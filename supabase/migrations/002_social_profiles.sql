-- Stage 13: social profile fields (followers/following counts).
-- Add to existing profiles table; applied separately from 002_characters_social.sql.

alter table public.profiles add column if not exists followers_count integer not null default 0;
alter table public.profiles add column if not exists following_count integer not null default 0;

create index profiles_followers_idx on public.profiles (followers_count desc);
create index profiles_following_idx on public.profiles (following_count desc);
