-- Stage 4 + 6: character catalog, discovery categories, creation data and access.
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
  description text not null default '',
  avatar_url text,
  visibility text not null default 'public',
  chat_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint characters_name_length check (char_length(name) between 1 and 60),
  constraint characters_tagline_length check (char_length(tagline) <= 120),
  constraint characters_description_length check (char_length(description) <= 1000),
  constraint characters_visibility_check check (visibility in ('public', 'private')),
  constraint characters_chat_count_check check (chat_count >= 0)
);

create table public.character_categories (
  character_id uuid not null references public.characters (id) on delete cascade,
  category_id text not null references public.categories (id) on delete cascade,
  primary key (character_id, category_id)
);

-- The character definition and speaking style are private to the creator.
create table public.character_private_details (
  character_id uuid primary key references public.characters (id) on delete cascade,
  definition text not null default '',
  speaking_style text not null default '',
  updated_at timestamptz not null default now(),
  constraint character_private_details_definition_length
    check (char_length(definition) <= 4000),
  constraint character_private_details_speaking_style_length
    check (char_length(speaking_style) <= 2000)
);

create table public.character_greetings (
  id uuid primary key default gen_random_uuid(),
  character_id uuid not null references public.characters (id) on delete cascade,
  content text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  constraint character_greetings_content_length
    check (char_length(content) between 1 and 1000)
);

alter table public.categories enable row level security;
alter table public.characters enable row level security;
alter table public.character_categories enable row level security;
alter table public.character_private_details enable row level security;
alter table public.character_greetings enable row level security;

create trigger characters_set_updated_at
  before update on public.characters
  for each row
  execute function public.set_updated_at();

create trigger character_private_details_set_updated_at
  before update on public.character_private_details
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
create index character_greetings_character_idx
  on public.character_greetings (character_id, sort_order);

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

create policy "creators_read_own_characters"
  on public.characters
  for select
  to authenticated
  using (creator_id = (select auth.uid()));

create policy "creators_create_own_characters"
  on public.characters
  for insert
  to authenticated
  with check (creator_id = (select auth.uid()));

create policy "creators_update_own_characters"
  on public.characters
  for update
  to authenticated
  using (creator_id = (select auth.uid()))
  with check (creator_id = (select auth.uid()));

create policy "creators_delete_own_characters"
  on public.characters
  for delete
  to authenticated
  using (creator_id = (select auth.uid()));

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

create policy "creators_manage_character_categories"
  on public.character_categories
  for all
  to authenticated
  using (
    exists (
      select 1
      from public.characters
      where characters.id = public.character_categories.character_id
        and characters.creator_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1
      from public.characters
      where characters.id = public.character_categories.character_id
        and characters.creator_id = (select auth.uid())
    )
  );

create policy "character_greetings_are_readable"
  on public.character_greetings
  for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.characters
      where characters.id = public.character_greetings.character_id
        and (
          characters.visibility = 'public'
          or characters.creator_id = (select auth.uid())
        )
    )
  );

create policy "creators_manage_character_greetings"
  on public.character_greetings
  for all
  to authenticated
  using (
    exists (
      select 1
      from public.characters
      where characters.id = public.character_greetings.character_id
        and characters.creator_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1
      from public.characters
      where characters.id = public.character_greetings.character_id
        and characters.creator_id = (select auth.uid())
    )
  );

create policy "creators_manage_character_details"
  on public.character_private_details
  for all
  to authenticated
  using (
    exists (
      select 1
      from public.characters
      where characters.id = public.character_private_details.character_id
        and characters.creator_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1
      from public.characters
      where characters.id = public.character_private_details.character_id
        and characters.creator_id = (select auth.uid())
    )
  );

grant select on table public.categories to anon, authenticated;
grant select on table public.characters to anon, authenticated;
grant select on table public.character_categories to anon, authenticated;
grant select on table public.character_greetings to anon, authenticated;
grant select, insert, update, delete on table public.characters to authenticated;
grant select, insert, update, delete on table public.character_categories to authenticated;
grant select, insert, update, delete on table public.character_greetings to authenticated;
grant select, insert, update, delete on table public.character_private_details to authenticated;

revoke insert, update, delete on table public.characters from anon;
revoke insert, update, delete on table public.character_categories from anon;
revoke insert, update, delete on table public.character_greetings from anon;
revoke all on table public.character_private_details from anon;
