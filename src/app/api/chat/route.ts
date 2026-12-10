import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/server";
import { getCharacterProfile, getEditableCharacter } from "@/server/services/character-service";
import {
  addAssistantMessage,
  addUserMessage,
  ensureConversationForCharacter,
  getConversation,
  type Conversation,
} from "@/server/services/conversation-service";
import { streamGeminiText } from "@/server/ai/streaming";
import { buildContext, type ConversationTurn } from "@/server/ai/context-manager";
import { buildPrompt } from "@/server/ai/prompt-builder";
import {
  AuthorizationError,
  getCurrentUser,
} from "@/server/security/authorization";
import { cookies } from "next/headers";

const MAX_MESSAGE_LENGTH = 4000;
const GUEST_COOKIE = "fable_guest_session";
const MAX_HISTORY_TURNS = 40;

interface IncomingMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

function errorResponse(error: unknown) {
  if (error instanceof AuthorizationError) {
    return NextResponse.json(
      { error: error.message },
      { status: error.status },
    );
  }

  const status =
    error && typeof error === "object" && "status" in error
      ? (error as { status?: unknown }).status
      : null;

  if (
    typeof status === "number" &&
    status >= 400 &&
    status <= 599
  ) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not process the chat." },
      { status },
    );
  }

  console.error("Chat request failed", error);

  return NextResponse.json(
    { error: "Could not process the chat." },
    { status: 500 },
  );
}

function parseHistory(value: unknown): IncomingMessage[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const now = new Date().toISOString();
  return value
    .filter((item): item is Record<string, unknown> => !!item && typeof item === "object")
    .filter((item) => item.role === "user" || item.role === "assistant")
    .map((item) => ({
      id: typeof item.id === "string" ? item.id : crypto.randomUUID(),
      role: item.role as "user" | "assistant",
      content:
        typeof item.content === "string"
          ? item.content.slice(0, MAX_MESSAGE_LENGTH)
          : "",
      createdAt: typeof item.createdAt === "string" ? item.createdAt : now,
    }))
    .filter((item) => item.content.trim().length > 0)
    .slice(-MAX_HISTORY_TURNS);
}

function toConversation(message: IncomingMessage[]): Conversation {
  const startedAt = message[0]?.createdAt ?? new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    characterId: "",
    messages: message,
    startedAt,
    updatedAt: new Date().toISOString(),
  };
}

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Sign-in is not configured yet." },
      { status: 503 },
    );
  }

  try {
    const body: unknown = await request.json().catch(() => null);

    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }

    const {
      characterId,
      message,
      sessionId,
      conversationId,
      history,
    } = body as Record<string, unknown>;

    if (typeof characterId !== "string" || !characterId.trim()) {
      return NextResponse.json(
        { error: "A character is required." },
        { status: 400 },
      );
    }

    if (typeof message !== "string" || !message.trim()) {
      return NextResponse.json(
        { error: "A message is required." },
        { status: 400 },
      );
    }

    const trimmedMessage = message.trim();

    if (trimmedMessage.length > MAX_MESSAGE_LENGTH) {
      return NextResponse.json(
        { error: `Messages must be ${MAX_MESSAGE_LENGTH} characters or fewer.` },
        { status: 400 },
      );
    }

    // Auth is checked first: an authenticated user must never be treated as a guest
    // even if a stale guest cookie exists.
    const user = await getCurrentUser().catch(() => null);

    let isGuest = false;
    if (!user) {
      const cookieStore = await cookies();
      const guestCookie = cookieStore.get(GUEST_COOKIE)?.value;
      if (!guestCookie) {
        return NextResponse.json(
          { error: "You need to sign in or start a guest session." },
          { status: 401 },
        );
      }
      if (
        typeof sessionId !== "string" ||
        sessionId !== guestCookie
      ) {
        return NextResponse.json(
          { error: "Invalid guest session." },
          { status: 403 },
        );
      }
      isGuest = true;
    }

    const character = await getCharacterProfile(characterId);

    if (!character) {
      return NextResponse.json(
        { error: "Character not found." },
        { status: 404 },
      );
    }

    if (isGuest && character.visibility !== "public") {
      return NextResponse.json(
        { error: "This character is private and not accessible to guests." },
        { status: 403 },
      );
    }

    const previousTurns = isGuest ? parseHistory(history) : [];
    const turns: ConversationTurn[] = previousTurns.map((turn) => ({
      role: turn.role,
      content: turn.content,
    }));
    const context = buildContext({ turns });

    let definition = "";
    let speakingStyle = "";

    if (isGuest) {
      // Guests never receive private definition/speaking style. Use only public
      // character information so replies still reflect the character's persona.
      definition = [
        `Name: ${character.name}`,
        character.tagline ? `Tagline: ${character.tagline}` : "",
        character.description ? `Background: ${character.description}` : "",
      ]
        .filter(Boolean)
        .join("\n");
    } else {
      try {
        const editable = user
          ? await getEditableCharacter(user.id, characterId)
          : null;
        if (editable) {
          definition = editable.definition;
          speakingStyle = editable.speakingStyle;
        }
      } catch {
        // Definition/style stay empty if they cannot be loaded for this user.
      }
    }

    const prompt = buildPrompt({ definition, speakingStyle, message: trimmedMessage, context });

    const chunks: string[] = [];
    for await (const chunk of streamGeminiText({ prompt })) {
      chunks.push(chunk.text);
    }

    const reply = chunks.join("").trim();

    if (!reply) {
      throw new Error("The AI service returned an empty response.");
    }

    const now = new Date().toISOString();
    const userMessage: IncomingMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: trimmedMessage,
      createdAt: now,
    };
    const assistantMessage: IncomingMessage = {
      id: crypto.randomUUID(),
      role: "assistant",
      content: reply,
      createdAt: now,
    };

    if (isGuest) {
      // Guest conversations are persisted client-side; the server performs no
      // DB writes for guests, keeping their data isolated in their own session.
      const messages = [...previousTurns, userMessage, assistantMessage];
      const conversation = toConversation(messages);
      conversation.id =
        typeof conversationId === "string" && conversationId.length <= 100
          ? conversationId
          : conversation.id;
      conversation.characterId = characterId;
      return NextResponse.json({ conversation });
    }

    // Authenticated flow: continue an existing owned conversation when a
    // conversationId is supplied (retry / continue), otherwise start a new one.
    const userId = user!.id;
    const existing =
      typeof conversationId === "string" && conversationId.trim()
        ? await getConversation(userId, conversationId)
        : null;

    const conversation =
      existing && existing.characterId === characterId
        ? existing
        : await ensureConversationForCharacter(userId, characterId);

    await addUserMessage(userId, conversation.id, trimmedMessage);
    await addAssistantMessage(conversation.id, reply);

    const finalConversation = await getConversation(userId, conversation.id);
    if (!finalConversation) {
      throw new Error("Could not load the conversation.");
    }

    return NextResponse.json({ conversation: finalConversation });
  } catch (error) {
    return errorResponse(error);
  }
}
