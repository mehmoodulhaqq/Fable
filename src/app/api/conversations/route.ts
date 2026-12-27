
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
    const user = await requireUser();

    const character = await getCharacterProfile(characterId);

    if (!character) {
      return NextResponse.json(
        { error: "Character not found." },
        { status: 404 },
      );
    }

    if (
      character.visibility === "private" &&
      character.creatorId !== user.id
    ) {
      return NextResponse.json(
        { error: "Character not found." },
        { status: 404 },
      );
    }

    // Create an empty conversation.
    // The chat workflow will request an AI-generated opening
    // greeting separately, which will be saved as an assistant message.
    const conversation = await createConversationForCharacter(
      user.id,
      characterId,
      "",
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
