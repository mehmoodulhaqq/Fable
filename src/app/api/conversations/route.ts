
import { NextResponse } from "next/server";

import {
  AuthorizationError,
  requireUser,
} from "@/server/security/authorization";

import {
  createConversationForCharacter,
} from "@/server/services/conversation-service";

import {
  getCharacterProfile,
} from "@/server/services/character-service";

export async function POST(request: Request) {
  // Validate request body.
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 },
    );
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 },
    );
  }

  const characterId = (body as Record<string, unknown>).characterId;

  if (
    typeof characterId !== "string" ||
    !characterId.trim() ||
    characterId.length > 128
  ) {
    return NextResponse.json(
      { error: "A valid character ID is required." },
      { status: 400 },
    );
  }

  try {
    // Authenticate using the server-side Supabase session.
    const user = await requireUser();

    // Verify that the character exists.
    const character = await getCharacterProfile(characterId);

    if (!character) {
      return NextResponse.json(
        { error: "Character not found." },
        { status: 404 },
      );
    }

    // Private characters are accessible only to their creators.
    if (
      character.visibility === "private" &&
      character.creatorId !== user.id
    ) {
      return NextResponse.json(
        { error: "Character not found." },
        { status: 404 },
      );
    }

    // Select one configured opening greeting at random.
    const greetings = Array.isArray(character.greetings)
      ? character.greetings.filter(
          (item): item is string =>
            typeof item === "string" && item.trim().length > 0,
        )
      : [];

    const openingGreeting =
      greetings.length > 0
        ? greetings[Math.floor(Math.random() * greetings.length)]
        : "";

    // Always create a fresh conversation and persist its greeting.
    const conversation = await createConversationForCharacter(
      user.id,
      characterId,
      openingGreeting,
    );

    return NextResponse.json(
      {
        success: true,
        conversationId: conversation.id,
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }

    console.error("Could not create a new conversation:", error);

    return NextResponse.json(
      { error: "Could not create a new conversation." },
      { status: 500 },
    );
  }
}
