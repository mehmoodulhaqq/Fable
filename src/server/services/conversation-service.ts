
import { createClient } from "@/lib/supabase/server";
import { generateSignedUrls } from "@/server/services/media-service";

const IMAGE_MESSAGE_TYPE = "fable-image";

export interface ConversationMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  type?: "text" | "image";
  imagePath?: string;
  imageUrl?: string;
  prompt?: string;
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

interface StoredImageMessage {
  type: typeof IMAGE_MESSAGE_TYPE;
  imagePath: string;
  prompt: string;
}

function parseStoredImageMessage(
  content: string,
): StoredImageMessage | null {
  const marker = "fable-image:";
  const hasMarker = content.startsWith(marker);
  const rawContent = hasMarker
    ? content.slice(marker.length)
    : content;

  try {
    const parsed: unknown = JSON.parse(rawContent);

    if (!parsed || typeof parsed !== "object") {
      return null;
    }

    const value = parsed as Record<string, unknown>;

    const imagePath =
      typeof value.imagePath === "string"
        ? value.imagePath
        : typeof value.path === "string"
          ? value.path
          : "";

    const isImageMessage =
      value.type === IMAGE_MESSAGE_TYPE || hasMarker;

    if (
      !isImageMessage ||
      !imagePath.trim() ||
      typeof value.prompt !== "string"
    ) {
      return null;
    }

    return {
      type: IMAGE_MESSAGE_TYPE,
      imagePath,
      prompt: value.prompt,
    };
  } catch {
    return null;
  }
}

function mapMessage(row: {
  id: string;
  role: string;
  content: string;
  created_at: string;
}): ConversationMessage {
  const imageMessage = parseStoredImageMessage(row.content);

  if (imageMessage) {
    return {
      id: row.id,
      role: row.role as "user" | "assistant",
      content: imageMessage.prompt,
      createdAt: row.created_at,
      type: "image",
      imagePath: imageMessage.imagePath,
      prompt: imageMessage.prompt,
    };
  }

  return {
    id: row.id,
    role: row.role as "user" | "assistant",
    content: row.content,
    createdAt: row.created_at,
    type: "text",
  };
}

/**
 * Counts the /imagine requests in a conversation.
 *
 * Failed image generations are included because the command is
 * saved as a user message before image generation begins.
 */
export function countImagineRequests(
  messages: ConversationMessage[],
): number {
  return messages.filter(
    (message) =>
      message.role === "user" &&
      /^\/imagine(?:\s+[\s\S]*)?$/i.test(message.content.trim()),
  ).length;
}

/**
 * Generates fresh signed URLs for image messages.
 * Unavailable images do not prevent conversations from loading.
 */
async function attachImageUrls(
  messages: ConversationMessage[],
): Promise<ConversationMessage[]> {
  const imageMessages = messages.filter(
    (message) => message.type === "image" && message.imagePath,
  );

  if (imageMessages.length === 0) {
    return messages;
  }

  const paths = imageMessages.map((message) => message.imagePath!);
  const signedUrls = await generateSignedUrls(paths);

  let imageIndex = 0;

  return messages.map((message) => {
    if (message.type !== "image" || !message.imagePath) {
      return message;
    }

    const imageUrl = signedUrls[imageIndex];
    imageIndex += 1;

    if (!imageUrl) {
      return message;
    }

    return {
      ...message,
      imageUrl,
    };
  });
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

function mapConversationRow(row: ConversationRow): Conversation {
  return {
    id: row.id,
    characterId: row.character_id,
    startedAt: row.started_at,
    updatedAt: row.updated_at,
    messages: [],
  };
}

/**
 * Loads lightweight conversation data for list pages.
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
 * Loads complete conversations for existing callers that need
 * full message histories.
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

  const result = conversations.map((conversation) => ({
    id: conversation.id,
    characterId: conversation.character_id,
    startedAt: conversation.started_at,
    updatedAt: conversation.updated_at,
    messages: messagesByConversation.get(conversation.id) ?? [],
  }));

  return Promise.all(
    result.map(async (conversation) => ({
      ...conversation,
      messages: await attachImageUrls(conversation.messages),
    })),
  );
}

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

  const mappedMessages = (messages ?? []).map(mapMessage);

  return {
    id: conversation.id,
    characterId: conversation.character_id,
    startedAt: conversation.started_at,
    updatedAt: conversation.updated_at,
    messages: await attachImageUrls(mappedMessages),
  };
}

export async function getConversation(
  userId: string,
  conversationId: string,
): Promise<Conversation | null> {
  return loadConversation(userId, conversationId);
}

/**
 * Returns the most recently updated conversation for the character,
 * or creates an empty one when none exists.
 *
 * Opening greetings are generated separately by the chat API.
 */
export async function ensureConversationForCharacter(
  userId: string,
  characterId: string,
  _openingGreeting = "",
): Promise<Conversation> {
  const supabase = await createClient();

  const { data: existing, error: findError } = await supabase
    .from("conversations")
    .select("id")
    .eq("creator_id", userId)
    .eq("character_id", characterId)
    .order("updated_at", { ascending: false })
    .order("started_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (findError) {
    throw findError;
  }

  if (existing) {
    const conversation = await loadConversation(userId, existing.id);

    if (!conversation) {
      throw new Error("Could not load the conversation.");
    }

    return conversation;
  }

  return createConversationForCharacter(userId, characterId);
}

/**
 * Creates a new empty conversation.
 * The chat API generates and persists its opening greeting separately.
 */
export async function createConversationForCharacter(
  userId: string,
  characterId: string,
  _openingGreeting = "",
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

  return mapConversationRow(created);
}

/**
 * Saves a user message and returns its database-generated ID
 * and timestamp.
 */
export async function addUserMessage(
  userId: string,
  conversationId: string,
  content: string,
): Promise<ConversationMessage> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("conversation_messages")
    .insert({
      conversation_id: conversationId,
      role: "user",
      content,
    })
    .select("id, role, content, created_at")
    .single();

  if (error || !data) {
    throw error ?? new Error("Could not save the user message.");
  }

  return mapMessage(data);
}

/**
 * Saves an assistant message and returns its database-generated ID
 * and timestamp.
 */
export async function addAssistantMessage(
  conversationId: string,
  content: string,
): Promise<ConversationMessage> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("conversation_messages")
    .insert({
      conversation_id: conversationId,
      role: "assistant",
      content,
    })
    .select("id, role, content, created_at")
    .single();

  if (error || !data) {
    throw error ?? new Error("Could not save the assistant message.");
  }

  return mapMessage(data);
}

/**
 * Saves a generated image as an assistant message.
 * The permanent Gallery object path is stored in the existing content column.
 */
export async function addImageMessage(
  userId: string,
  conversationId: string,
  prompt: string,
  imagePath: string,
): Promise<ConversationMessage> {
  const supabase = await createClient();

  // Confirm ownership before inserting an image into the conversation.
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

  const storedContent: StoredImageMessage = {
    type: IMAGE_MESSAGE_TYPE,
    imagePath,
    prompt: prompt.trim(),
  };

  const { data, error } = await supabase
    .from("conversation_messages")
    .insert({
      conversation_id: conversationId,
      role: "assistant",
      content: JSON.stringify(storedContent),
    })
    .select("id, role, content, created_at")
    .single();

  if (error || !data) {
    throw error ?? new Error("Could not save the image message.");
  }

  const message = mapMessage(data);
  const [messageWithUrl] = await attachImageUrls([message]);

  return messageWithUrl ?? message;
}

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
