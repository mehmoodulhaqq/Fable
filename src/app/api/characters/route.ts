import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/server";
import {
  CharacterError,
  createCharacter,
  parseCharacterInput,
  updateCharacter,
} from "@/server/services/character-service";
import {
  AuthorizationError,
  requireUser,
} from "@/server/security/authorization";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function errorResponse(error: unknown) {
  if (error instanceof AuthorizationError) {
    return NextResponse.json(
      { error: error.message },
      { status: error.status },
    );
  }

  if (error instanceof CharacterError) {
    return NextResponse.json(
      { error: error.message },
      { status: error.status },
    );
  }

  console.error("Character request failed", error);

  return NextResponse.json(
    { error: "Could not save the character." },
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

  const body: unknown = await request.json().catch(() => null);

  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const { values, errors } = parseCharacterInput(body);

  if (Object.keys(errors).length > 0) {
    return NextResponse.json(
      { error: "Please fix the highlighted fields.", errors },
      { status: 400 },
    );
  }

  try {
    const user = await requireUser();
    const id = await createCharacter(user.id, values);

    return NextResponse.json({ id }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Sign-in is not configured yet." },
      { status: 503 },
    );
  }

  const body: unknown = await request.json().catch(() => null);

  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const id = (body as Record<string, unknown>).id;

  if (typeof id !== "string" || !UUID_PATTERN.test(id)) {
    return NextResponse.json(
      { error: "Character not found." },
      { status: 404 },
    );
  }

  const { values, errors } = parseCharacterInput(body);

  if (Object.keys(errors).length > 0) {
    return NextResponse.json(
      { error: "Please fix the highlighted fields.", errors },
      { status: 400 },
    );
  }

  try {
    const user = await requireUser();
    await updateCharacter(user.id, id, values);

    return NextResponse.json({ id });
  } catch (error) {
    return errorResponse(error);
  }
}
