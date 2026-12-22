import { createClient } from "@/lib/supabase/server";

export interface ConversationMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

export interface Conversation {
  id: string;
  characterId: string;
  startedAt: string;
  updatedAt: string;
  messages: ConversationMessage[];
}

export interface ConversationSummary {
  id: string;
  characterId: string;
  startedAt: string;
  updatedAt: string;
  messageCount: number;
  latestMessage: string | null;
}

interface ConversationRow {
  id: string;
  character_id: string;
  started_at: string;
  updated_at: string;
}

interface MessageRow {
  id: string;
  conversation_id: string;
  role: string;
  content: string;
  created_at: string;
}

interface ConversationSummaryRow {
  id: string;
  character_id: string;
  started_at: string;
  updated_at: string;
  message_count: number;
  latest_message: string | null;
}

function mapMessage(row: {
  id: string;
  role: string;
  content: string;
  created_at: string;
}): ConversationMessage {
  return {
    id: row.id,
    role: row.role as "user" | "assistant",
    content: row.content,
    createdAt: row.created_at,
  };
}

function mapConversationSummary(
  row: ConversationSummaryRow,
): ConversationSummary {
  return {
    id: row.id,
    characterId: row.character_id,
    startedAt: row.started_at,
    updatedAt: row.updated_at,
    messageCount: Number(row.message_count),
    latestMessage: row.latest_message,
  };
}

/**
 * Loads lightweight conversation data for list pages.
 *
 * The database function calculates message counts and retrieves
 * the latest message without transferring complete message histories.
 */
async function loadConversationSummaries(
  userId: string,
  characterId?: string,
): Promise<ConversationSummary[]> {
  const supabase = await createClient();

  const rpcClient = supabase as unknown as {
    rpc: (
      functionName: string,
      args: {
        p_user_id: string;
        p_character_id: string | null;
      },
    ) => Promise<{
      data: ConversationSummaryRow[] | null;
      error: { message: string } | null;
    }>;
  };

  const { data, error } = await rpcClient.rpc(
    "list_conversation_summaries",
    {
      p_user_id: userId,
      p_character_id: characterId ?? null,
    },
  );

  if (error) {
    throw new Error(
      `Could not load conversation summaries: ${error.message}`,
    );
  }

  return (data ?? []).map(mapConversationSummary);
}

export async function listConversationSummariesForUser(
  userId: string,
): Promise<ConversationSummary[]> {
  return loadConversationSummaries(userId);
}

export async function listConversationSummariesForCharacter(
  userId: string,
  characterId: string,
): Promise<ConversationSummary[]> {
  return loadConversationSummaries(userId, characterId);
}

/**
 * Loads complete conversations for features that actually need
 * the message history, such as the chat workspace.
 *
 * Messages are fetched in batches rather than one query per conversation.
 */
async function loadFullConversationList(
  userId: string,
  characterId?: string,
): Promise<Conversation[]> {
  const supabase = await createClient();

  let query = supabase
    .from("conversations")
    .select("id, character_id, started_at, updated_at")
    .eq("creator_id", userId);

  if (characterId) {
    query = query.eq("character_id", characterId);
  }

  const { data: conversationRows, error } = await query
    .order("started_at", { ascending: false })
    .order("id", { ascending: false });

  if (error) {
    throw error;
  }

  const conversations = (conversationRows ?? []) as ConversationRow[];

  if (conversations.length === 0) {
    return [];
  }

  const messagesByConversation = new Map<string, ConversationMessage[]>();

  for (const conversation of conversations) {
    messagesByConversation.set(conversation.id, []);
  }

  const conversationIds = conversations.map(
    (conversation) => conversation.id,
  );

  const conversationBatchSize = 100;
  const messagePageSize = 1000;

  for (
    let batchStart = 0;
    batchStart < conversationIds.length;
    batchStart += conversationBatchSize
  ) {
    const batchIds = conversationIds.slice(
      batchStart,
      batchStart + conversationBatchSize,
    );

    let offset = 0;

    while (true) {
      const { data: messageRows, error: messagesError } = await supabase
        .from("conversation_messages")
        .select("id, conversation_id, role, content, created_at")
        .in("conversation_id", batchIds)
        .order("created_at", { ascending: true })
        .order("id", { ascending: true })
        .range(offset, offset + messagePageSize - 1);

      if (messagesError) {
        throw messagesError;
      }

      const messages = (messageRows ?? []) as MessageRow[];

      for (const message of messages) {
        messagesByConversation.get(message.conversation_id)?.push(
          mapMessage(message),
        );
      }

      if (messages.length < messagePageSize) {
        break;
      }

      offset += messagePageSize;
    }
  }

  return conversations.map((conversation) => ({
    id: conversation.id,
    characterId: conversation.character_id,
    startedAt: conversation.started_at,
    updatedAt: conversation.updated_at,
    messages: messagesByConversation.get(conversation.id) ?? [],
  }));
}

/**
 * Full-history methods remain available for existing callers.
 * List pages should use the lightweight summary methods above.
 */
export async function listConversationsForUser(
  userId: string,
): Promise<Conversation[]> {
  return loadFullConversationList(userId);
}

export async function listConversationsForCharacter(
  userId: string,
  characterId: string,
): Promise<Conversation[]> {
  return loadFullConversationList(userId, characterId);
}

async function loadConversation(
  userId: string,
  conversationId: string,
): Promise<Conversation | null> {
  const supabase = await createClient();

  const { data: conversation, error } = await supabase
    .from("conversations")
    .select("id, character_id, started_at, updated_at")
    .eq("id", conversationId)
    .eq("creator_id", userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (!conversation) {
    return null;
  }

  const { data: messages, error: messagesError } = await supabase
    .from("conversation_messages")
    .select("id, role, content, created_at")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: true })
    .order("id", { ascending: true });

  if (messagesError) {
    throw messagesError;
  }

  return {
    id: conversation.id,
    characterId: conversation.character_id,
    startedAt: conversation.started_at,
    updatedAt: conversation.updated_at,
    messages: (messages ?? []).map(mapMessage),
  };
}

export async function getConversation(
  userId: string,
  conversationId: string,
): Promise<Conversation | null> {
  return loadConversation(userId, conversationId);
}

export async function ensureConversationForCharacter(
  userId: string,
  characterId: string,
): Promise<Conversation> {
  const supabase = await createClient();

  const { data: existing, error: findError } = await supabase
    .from("conversations")
    .select("id")
    .eq("creator_id", userId)
    .eq("character_id", characterId)
    .order("started_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (findError) throw findError;

  if (existing) {
    const conversation = await loadConversation(userId, existing.id);

    if (!conversation) {
      throw new Error("Could not load the conversation.");
    }

    return conversation;
  }

  const { data: created, error } = await supabase
    .from("conversations")
    .insert({
      character_id: characterId,
      creator_id: userId,
    })
    .select("id, character_id, started_at, updated_at")
    .single();

  if (error || !created) {
    throw error ?? new Error("Could not create the conversation.");
  }

  const conversation = await loadConversation(userId, created.id);

  if (!conversation) {
    throw new Error("Could not load the conversation.");
  }

  return conversation;
}

/**
 * Always creates a new conversation for the specified character.
 *
 * Unlike ensureConversationForCharacter(), this function does not
 * search for or reuse an existing conversation.
 */
export async function createConversationForCharacter(
  userId: string,
  characterId: string,
): Promise<Conversation> {
  const supabase = await createClient();

  const { data: created, error } = await supabase
    .from("conversations")
    .insert({
      character_id: characterId,
      creator_id: userId,
    })
    .select("id, character_id, started_at, updated_at")
    .single();

  if (error || !created) {
    throw error ?? new Error("Could not create the conversation.");
  }

  const conversation = await loadConversation(userId, created.id);

  if (!conversation) {
    throw new Error("Could not load the conversation.");
  }

  return conversation;
}

export async function addUserMessage(
  userId: string,
  conversationId: string,
  content: string,
): Promise<void> {
  const supabase = await createClient();

  const { error } = await supabase.from("conversation_messages").insert({
    conversation_id: conversationId,
    role: "user",
    content,
  });

  if (error) {
    throw error;
  }
}

export async function addAssistantMessage(
  conversationId: string,
  content: string,
): Promise<void> {
  const supabase = await createClient();

  const { error } = await supabase.from("conversation_messages").insert({
    conversation_id: conversationId,
    role: "assistant",
    content,
  });

  if (error) {
    throw error;
  }
}

/**
 * Removes specified message IDs after verifying conversation ownership.
 *
 * Uses a lightweight ownership query instead of loading the entire
 * conversation history just to check whether it exists.
 */
export async function truncateConversationAfter(
  userId: string,
  conversationId: string,
  messageIds: string[],
): Promise<void> {
  if (messageIds.length === 0) return;

  const supabase = await createClient();

  const { data: conversation, error: conversationError } = await supabase
    .from("conversations")
    .select("id")
    .eq("id", conversationId)
    .eq("creator_id", userId)
    .maybeSingle();

  if (conversationError) {
    throw conversationError;
  }

  if (!conversation) {
    throw new Error("Could not load the conversation.");
  }

  const { error } = await supabase
    .from("conversation_messages")
    .delete()
    .eq("conversation_id", conversationId)
    .in("id", messageIds);

  if (error) {
    throw error;
  }
}

export async function deleteConversation(
  userId: string,
  conversationId: string,
): Promise<void> {
  const supabase = await createClient();

  const { error } = await supabase
    .from("conversations")
    .delete()
    .eq("id", conversationId)
    .eq("creator_id", userId);

  if (error) {
    throw error;
  }
}