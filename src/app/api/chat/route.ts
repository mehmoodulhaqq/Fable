import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/server";
import { getCharacterProfile, getEditableCharacter } from "@/server/services/character-service";
import {
  addAssistantMessage,
  addUserMessage,
  ensureConversationForCharacter,
  getConversation,
} from "@/server/services/conversation-service";
import { streamGeminiText } from "@/server/ai/streaming";
import { buildContext } from "@/server/ai/context-manager";
import { buildPrompt } from "@/server/ai/prompt-builder";
import {
  AuthorizationError,
  requireUser,
} from "@/server/security/authorization";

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
    const user = await requireUser();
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
        {
          error: `Messages must be ${MAX_MESSAGE_LENGTH} characters or fewer.`,
        },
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

    let definition = "";
    let speakingStyle = "";

    try {
      const editable = await getEditableCharacter(user.id, characterId);

      if (editable) {
        definition = editable.definition;
        speakingStyle = editable.speakingStyle;
      }
    } catch {
      // The definition is private to the character creator.
    }

    const conversation = await ensureConversationForCharacter(
      user.id,
      characterId,
    );

    await addUserMessage(user.id, conversation.id, trimmedMessage);

    const updated = await getConversation(user.id, conversation.id);

    if (!updated) {
      throw new Error("Could not load the conversation.");
    }

    const turns = updated.messages.map((message) => ({
      role: message.role,
      content: message.content,
    }));
    const context = buildContext({ turns: turns.slice(0, -1) });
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

    await addAssistantMessage(conversation.id, reply);

    const finalConversation = await getConversation(
      user.id,
      conversation.id,
    );

    if (!finalConversation) {
      throw new Error("Could not load the conversation.");
    }

    return NextResponse.json({ conversation: finalConversation });
  } catch (error) {
    return errorResponse(error);
  }
}
