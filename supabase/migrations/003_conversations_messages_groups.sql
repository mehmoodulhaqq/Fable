-- Stage 8: conversations and their messages. Group conversations arrive in Stage 11.

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  character_id uuid not null references public.characters (id) on delete cascade,
  creator_id uuid not null references public.profiles (id) on delete set null,
  started_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint conversations_character_creator_unique
    unique (character_id, creator_id)
);

create table public.conversation_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now(),
  constraint conversation_messages_content_length
    check (char_length(content) <= 4000)
);

alter table public.conversations enable row level security;
alter table public.conversation_messages enable row level security;

create trigger conversations_set_updated_at
  before update on public.conversations
  for each row
  execute function public.set_updated_at();

create index conversations_character_idx
  on public.conversations (character_id);

create index conversation_messages_conversation_idx
  on public.conversation_messages (conversation_id, created_at);

create policy "conversations_are_private"
  on public.conversations
  for select
  to authenticated
  using (creator_id = (select auth.uid()));

create policy "conversations_owners_manage"
  on public.conversations
  for all
  to authenticated
  using (creator_id = (select auth.uid()))
  with check (creator_id = (select auth.uid()));

create policy "conversation_messages_are_private"
  on public.conversation_messages
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.conversations
      where conversations.id = public.conversation_messages.conversation_id
        and conversations.creator_id = (select auth.uid())
    )
  );

create policy "conversation_messages_owners_manage"
  on public.conversation_messages
  for all
  to authenticated
  using (
    exists (
      select 1
      from public.conversations
      where conversations.id = public.conversation_messages.conversation_id
        and conversations.creator_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1
      from public.conversations
      where conversations.id = public.conversation_messages.conversation_id
        and conversations.creator_id = (select auth.uid())
    )
  );

grant select on table public.conversations to authenticated;
grant select, insert, update, delete on table public.conversation_messages to authenticated;
revoke all on table public.conversations from anon;
revoke all on table public.conversation_messages from anon;
