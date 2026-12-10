-- Stage 4: character catalog, discovery categories and their public access.
-- Social tables and creator write policies arrive with their own stages.

create table public.categories (
  id text primary key,
  name text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  constraint categories_id_format check (id ~ '^[a-z0-9-]{2,32}$'),
  constraint categories_name_length check (char_length(name) between 1 and 40)
);

create table public.characters (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid references public.profiles (id) on delete set null,
  name text not null,
  tagline text not null default '',
  avatar_url text,
  visibility text not null default 'public',
  chat_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint characters_name_length check (char_length(name) between 1 and 60),
  constraint characters_tagline_length check (char_length(tagline) <= 120),
  constraint characters_visibility_check check (visibility in ('public', 'private')),
  constraint characters_chat_count_check check (chat_count >= 0)
);

create table public.character_categories (
  character_id uuid not null references public.characters (id) on delete cascade,
  category_id text not null references public.categories (id) on delete cascade,
  primary key (character_id, category_id)
);

alter table public.categories enable row level security;
alter table public.characters enable row level security;
alter table public.character_categories enable row level security;

create trigger characters_set_updated_at
  before update on public.characters
  for each row
  execute function public.set_updated_at();

create index characters_public_latest_idx
  on public.characters (created_at desc)
  where visibility = 'public';

create index characters_public_chat_idx
  on public.characters (chat_count desc)
  where visibility = 'public';

create index characters_creator_idx on public.characters (creator_id);
create index character_categories_category_idx
  on public.character_categories (category_id);

create policy "categories_are_publicly_readable"
  on public.categories
  for select
  to anon, authenticated
  using (true);

create policy "public_characters_are_readable"
  on public.characters
  for select
  to anon, authenticated
  using (visibility = 'public');

create policy "public_character_categories_are_readable"
  on public.character_categories
  for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.characters
      where characters.id = public.character_categories.character_id
        and characters.visibility = 'public'
    )
  );

grant select on table public.categories to anon, authenticated;
grant select on table public.characters to anon, authenticated;
grant select on table public.character_categories to anon, authenticated;
