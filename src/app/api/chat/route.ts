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
import { buildContext } from "@/server/ai/context-manager";
import { buildPrompt } from "@/server/ai/prompt-builder";
import {
  AuthorizationError,
  requireUser,
} from "@/server/security/authorization";
import { cookies } from "next/headers";

const MAX_MESSAGE_LENGTH = 4000;

function errorResponse(error: unknown) {
  if (error instanceof AuthorizationError) {
    return NextResponse.json(
      { error: error.message },
      { status: error.status },
    );
  }

  console.error("Chat request failed", error);

  return NextResponse.json(
    { error: "Could not process the chat." },
    { status: 500 },
  );
}

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Sign-in is not configured yet." },
      { status: 503 },
    );
  }

  try {
    // Check for guest session cookie first
    const cookieStore = await cookies();
    const guestSessionCookie = cookieStore.get("fable_guest_session");

    let isGuest = false;
    let userId: string | null = null;

    // Definition and speaking style - accessible only by character creator
    let definition = "";
    let speakingStyle = "";

    if (guestSessionCookie) {
      isGuest = true;
      userId = null;
      // Guests cannot access private character definitions/styles
    } else {
      try {
        const user = await requireUser();
        userId = user.id;
      } catch (err) {
        return errorResponse(err instanceof AuthorizationError ? err : new Error("Unauthorized"));
      }
    }

    const body: unknown = await request.json().catch(() => null);

    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }

    const { characterId, message } = body as Record<string, unknown>;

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

    const character = await getCharacterProfile(characterId);

    if (!character) {
      return NextResponse.json(
        { error: "Character not found." },
        { status: 404 },
      );
    }

    // Guests can only chat with public characters
    if (isGuest && character.visibility !== "public") {
      return NextResponse.json(
        { error: "This character is private and not accessible to guests." },
        { status: 403 },
      );
    }

    // For authenticated users, fetch definition/style
    // (for guests, these remain empty - definition access is via RLS)
    if (!isGuest) {
      try {
        const editable = await getEditableCharacter(userId!, characterId);

        if (editable) {
          definition = editable.definition;
          speakingStyle = editable.speakingStyle;
        }
      } catch {
        // definition and speakingStyle remain empty strings
      }
    }

    let conversation: Conversation | null = null;

    if (isGuest) {
      // ===== GUEST FLOW =====
      // Generate a conversation ID
      const conversationId = crypto.randomUUID();

      // Build initial conversation object
      const initialConversation: {
        id: string;
        characterId: string;
        messages: Array<{ id: string; role: "user" | "assistant"; content: string; createdAt: string }>;
        startedAt: string;
        updatedAt: string;
      } = {
        id: conversationId,
        characterId,
        messages: [],
        startedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      // Add user message
      initialConversation.messages.push({
        id: crypto.randomUUID(),
        role: "user",
        content: trimmedMessage,
        createdAt: new Date().toISOString(),
      });

      // Build prompt - for guests, use empty definition/style
      const prompt = buildPrompt({
        definition, // empty string for guests
        speakingStyle, // empty string for guests
        message: trimmedMessage,
        context: buildContext({ turns: [] }), // no prior turns yet
      });

      const chunks: string[] = [];

      for await (const chunk of streamGeminiText({ prompt })) {
        chunks.push(chunk.text);
      }

      const reply = chunks.join("").trim();

      if (!reply) {
        throw new Error("The AI service returned an empty response.");
      }

      // Add assistant message
      initialConversation.messages.push({
        id: crypto.randomUUID(),
        role: "assistant",
        content: reply,
        createdAt: new Date().toISOString(),
      });

      // Save conversation to localStorage
      try {
        if (typeof localStorage !== "undefined") {
          localStorage.setItem(
            `fable.chat.${conversationId}`,
            JSON.stringify(initialConversation)
          );
        }
      } catch {
        // localStorage full or unavailable; continue without persistence
      }

      return NextResponse.json({ conversation: initialConversation });
    }

    // ===== AUTHENTICATED FLOW =====
    // Ensure a conversation exists (or create new one - Issue C fix)
    conversation = await ensureConversationForCharacter(userId!, characterId);

    // Add user message
    await addUserMessage(userId!, conversation.id, trimmedMessage);

    // AI generation for authenticated users
    const context = buildContext({ turns: conversation.messages.slice(0, -1) });
    const prompt = buildPrompt({
      definition,
      speakingStyle,
      message: trimmedMessage,
      context,
    });

    const chunks: string[] = [];

    for await (const chunk of streamGeminiText({ prompt })) {
      chunks.push(chunk.text);
    }

    const reply = chunks.join("").trim();

    if (!reply) {
      throw new Error("The AI service returned an empty response.");
    }

    // Add assistant message
    await addAssistantMessage(conversation.id, reply);

    // Return updated conversation
    const finalConversation = await getConversation(userId!, conversation.id);
    if (!finalConversation) {
      throw new Error("Could not load the conversation.");
    }

    return NextResponse.json({ conversation: finalConversation });
  } catch (error) {
    return errorResponse(error);
  }
}