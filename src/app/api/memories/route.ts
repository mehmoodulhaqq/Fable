
import { NextResponse } from "next/server";

import { getCharacterProfile } from "@/server/services/character-service";
import {
  addMemory,
  deleteMemory,
  updateMemory,
  type MemoryKind,
} from "@/server/services/memory-service";
import {
  AuthorizationError,
  requireUser,
} from "@/server/security/authorization";

const VALID_MEMORY_KINDS: MemoryKind[] = [
  "preference",
  "event",
  "backstory",
];

const MAX_CONTENT_LENGTH = 1000;

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

function parseMemoryKind(value: unknown): MemoryKind | null {
  if (
    typeof value === "string" &&
    VALID_MEMORY_KINDS.includes(value as MemoryKind)
  ) {
    return value as MemoryKind;
  }

  return null;
}

function parseContent(value: unknown): string | null {
  if (typeof value !== "string") return null;

  const content = value.trim();

  if (!content || content.length > MAX_CONTENT_LENGTH) {
    return null;
  }

  return content;
}

async function readBody(request: Request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

async function verifyCharacterAccess(
  characterId: string,
  userId: string,
): Promise<boolean> {
  const character = await getCharacterProfile(characterId);

  if (!character) return false;

  if (
    character.visibility === "private" &&
    character.creatorId !== userId
  ) {
    return false;
  }

  return true;
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = await readBody(request);

    if (!body || typeof body !== "object") {
      return errorResponse("Invalid request body.", 400);
    }

    const { characterId } = body as Record<string, unknown>;
    const kind = parseMemoryKind(
      (body as Record<string, unknown>).kind,
    );
    const content = parseContent(
      (body as Record<string, unknown>).content,
    );

    if (typeof characterId !== "string" || !characterId.trim()) {
      return errorResponse("A character ID is required.", 400);
    }

    if (!kind) {
      return errorResponse("Choose a valid memory type.", 400);
    }

    if (!content) {
      return errorResponse(
        `Memory content is required and must be ${MAX_CONTENT_LENGTH} characters or fewer.`,
        400,
      );
    }

    const canAccess = await verifyCharacterAccess(
      characterId,
      user.id,
    );

    if (!canAccess) {
      return errorResponse("Character not found or unavailable.", 404);
    }

    const memory = await addMemory(characterId, kind, content);

    return NextResponse.json({ memory }, { status: 201 });
  } catch (error) {
    console.error("Could not create memory", error);

    if (error instanceof AuthorizationError) {
      return errorResponse(error.message, error.status);
    }

    return errorResponse("Could not create this memory.", 500);
  }
}

export async function PATCH(request: Request) {
  try {
    await requireUser();

    const body = await readBody(request);

    if (!body || typeof body !== "object") {
      return errorResponse("Invalid request body.", 400);
    }

    const values = body as Record<string, unknown>;
    const memoryId = values.memoryId;
    const kind = parseMemoryKind(values.kind);
    const content = parseContent(values.content);

    if (typeof memoryId !== "string" || !memoryId.trim()) {
      return errorResponse("A memory ID is required.", 400);
    }

    if (!kind) {
      return errorResponse("Choose a valid memory type.", 400);
    }

    if (!content) {
      return errorResponse(
        `Memory content is required and must be ${MAX_CONTENT_LENGTH} characters or fewer.`,
        400,
      );
    }

    const memory = await updateMemory(memoryId, kind, content);

    if (!memory) {
      return errorResponse("Memory not found.", 404);
    }

    return NextResponse.json({ memory });
  } catch (error) {
    console.error("Could not update memory", error);

    if (error instanceof AuthorizationError) {
      return errorResponse(error.message, error.status);
    }

    return errorResponse("Could not update this memory.", 500);
  }
}

export async function DELETE(request: Request) {
  try {
    await requireUser();

    const body = await readBody(request);

    if (!body || typeof body !== "object") {
      return errorResponse("Invalid request body.", 400);
    }

    const memoryId = (body as Record<string, unknown>).memoryId;

    if (typeof memoryId !== "string" || !memoryId.trim()) {
      return errorResponse("A memory ID is required.", 400);
    }

    const deleted = await deleteMemory(memoryId);

    if (!deleted) {
      return errorResponse("Memory not found.", 404);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Could not delete memory", error);

    if (error instanceof AuthorizationError) {
      return errorResponse(error.message, error.status);
    }

    return errorResponse("Could not delete this memory.", 500);
  }
}
