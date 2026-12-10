
-- Stage 8: Conversations and their messages.
-- Group conversations arrive in Stage 11.

CREATE TABLE public.conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  character_id UUID NOT NULL REFERENCES public.characters (id) ON DELETE CASCADE,
  creator_id UUID REFERENCES public.profiles (id) ON DELETE SET NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.conversation_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.conversations (id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT conversation_messages_content_length
    CHECK (CHAR_LENGTH(content) <= 4000)
);

ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversation_messages ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER conversations_set_updated_at
  BEFORE UPDATE ON public.conversations
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX conversations_character_idx
  ON public.conversations (character_id);

CREATE INDEX conversation_messages_conversation_idx
  ON public.conversation_messages (conversation_id, created_at);

CREATE POLICY "conversations_are_private"
  ON public.conversations
  FOR SELECT
  TO authenticated
  USING (creator_id = (SELECT auth.uid()));

CREATE POLICY "conversations_owners_manage"
  ON public.conversations
  FOR ALL
  TO authenticated
  USING (creator_id = (SELECT auth.uid()))
  WITH CHECK (creator_id = (SELECT auth.uid()));

CREATE POLICY "conversation_messages_are_private"
  ON public.conversation_messages
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.conversations
      WHERE conversations.id = conversation_messages.conversation_id
        AND conversations.creator_id = (SELECT auth.uid())
    )
  );

CREATE POLICY "conversation_messages_owners_manage"
  ON public.conversation_messages
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.conversations
      WHERE conversations.id = conversation_messages.conversation_id
        AND conversations.creator_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.conversations
      WHERE conversations.id = conversation_messages.conversation_id
        AND conversations.creator_id = (SELECT auth.uid())
    )
  );

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.conversations TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.conversation_messages TO authenticated;

REVOKE ALL ON TABLE public.conversations FROM anon;
REVOKE ALL ON TABLE public.conversation_messages FROM anon;


-- Stage 11: Groups and group memberships.

CREATE TABLE public.groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  creator_id UUID REFERENCES public.profiles (id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT groups_name_length CHECK (CHAR_LENGTH(name) BETWEEN 1 AND 60)
);

CREATE TABLE public.group_members (
  group_id UUID NOT NULL REFERENCES public.groups (id) ON DELETE CASCADE,
  character_id UUID NOT NULL REFERENCES public.characters (id) ON DELETE CASCADE,
  PRIMARY KEY (group_id, character_id)
);

ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER groups_set_updated_at
  BEFORE UPDATE ON public.groups
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX groups_creator_idx ON public.groups (creator_id);
CREATE INDEX group_members_group_idx ON public.group_members (group_id);


-- Group conversations for AI character group chats.

CREATE TABLE public.group_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES public.groups (id) ON DELETE CASCADE,
  creator_id UUID REFERENCES public.profiles (id) ON DELETE SET NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.group_conversation_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_conversation_id UUID NOT NULL REFERENCES public.group_conversations (id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.group_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_conversation_messages ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER group_conversations_set_updated_at
  BEFORE UPDATE ON public.group_conversations
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX group_conversations_group_idx
  ON public.group_conversations (group_id);

CREATE INDEX group_conversation_messages_conversation_idx
  ON public.group_conversation_messages (group_conversation_id, created_at);


CREATE POLICY "groups_are_private"
  ON public.groups
  FOR SELECT
  TO authenticated
  USING (creator_id = (SELECT auth.uid()));

CREATE POLICY "groups_owners_manage"
  ON public.groups
  FOR ALL
  TO authenticated
  USING (creator_id = (SELECT auth.uid()))
  WITH CHECK (creator_id = (SELECT auth.uid()));

CREATE POLICY "group_members_are_private"
  ON public.group_members
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.groups
      WHERE groups.id = group_members.group_id
        AND groups.creator_id = (SELECT auth.uid())
    )
  );

CREATE POLICY "group_members_manage"
  ON public.group_members
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.groups
      WHERE groups.id = group_members.group_id
        AND groups.creator_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.groups
      WHERE groups.id = group_members.group_id
        AND groups.creator_id = (SELECT auth.uid())
    )
  );


CREATE POLICY "group_conversations_are_private"
  ON public.group_conversations
  FOR SELECT
  TO authenticated
  USING (creator_id = (SELECT auth.uid()));

CREATE POLICY "group_conversations_owners_manage"
  ON public.group_conversations
  FOR ALL
  TO authenticated
  USING (creator_id = (SELECT auth.uid()))
  WITH CHECK (creator_id = (SELECT auth.uid()));

CREATE POLICY "group_conversation_messages_are_private"
  ON public.group_conversation_messages
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.group_conversations
      WHERE group_conversations.id = group_conversation_messages.group_conversation_id
        AND group_conversations.creator_id = (SELECT auth.uid())
    )
  );

CREATE POLICY "group_conversation_messages_owners_manage"
  ON public.group_conversation_messages
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.group_conversations
      WHERE group_conversations.id = group_conversation_messages.group_conversation_id
        AND group_conversations.creator_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.group_conversations
      WHERE group_conversations.id = group_conversation_messages.group_conversation_id
        AND group_conversations.creator_id = (SELECT auth.uid())
    )
  );

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.groups TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.group_members TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.group_conversations TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.group_conversation_messages TO authenticated;

REVOKE ALL ON TABLE public.groups FROM anon;
REVOKE ALL ON TABLE public.group_members FROM anon;
REVOKE ALL ON TABLE public.group_conversations FROM anon;
REVOKE ALL ON TABLE public.group_conversation_messages FROM anon;
