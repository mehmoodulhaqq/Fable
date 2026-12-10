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
    .order("created_at", { ascending: true });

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

export async function listConversationsForUser(
  userId: string,
): Promise<Conversation[]> {
  const supabase = await createClient();
  const { data: conversations, error } = await supabase
    .from("conversations")
    .select("id, character_id, started_at, updated_at")
    .eq("creator_id", userId)
    .order("started_at", { ascending: false });

  if (error) {
    throw error;
  }

  const loaded: Conversation[] = [];

  for (const conversation of conversations ?? []) {
    const full = await loadConversation(userId, conversation.id);

    if (full) {
      loaded.push(full);
    }
  }

  return loaded;
}

export async function listConversationsForCharacter(
  userId: string,
  characterId: string,
): Promise<Conversation[]> {
  const conversations = await listConversationsForUser(userId);

  return conversations.filter(
    (conversation) => conversation.characterId === characterId,
  );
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
    if (!conversation) throw new Error("Could not load the conversation.");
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

/** Remove message ids (and, at call sites, every invalidated later message). */
export async function truncateConversationAfter(
  userId: string,
  conversationId: string,
  messageIds: string[],
): Promise<void> {
  if (messageIds.length === 0) return;

  const conversation = await getConversation(userId, conversationId);
  if (!conversation) throw new Error("Could not load the conversation.");

  const supabase = await createClient();
  const { error } = await supabase
    .from("conversation_messages")
    .delete()
    .eq("conversation_id", conversationId)
    .in("id", messageIds);

  if (error) throw error;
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

  if (error) throw error;
}
