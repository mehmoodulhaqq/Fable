
import { NextResponse } from "next/server";
import {
  createClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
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

const CHARACTER_BUCKET = "character-images";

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
    { error: "Could not process the character request." },
    { status: 500 },
  );
}

/**
 * Extracts a character image path only when:
 * - The URL belongs to this Supabase project.
 * - The URL belongs to the character-images bucket.
 * - The image is stored inside the authenticated user's folder.
 *
 * External image URLs and other users' images are never removed.
 */
function getOwnedCharacterImagePath(
  avatarUrl: string | null,
  userId: string,
): string | null {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

  if (!avatarUrl || !supabaseUrl) {
    return null;
  }

  try {
    const imageUrl = new URL(avatarUrl);
    const projectUrl = new URL(supabaseUrl);

    const expectedPrefix =
      `/storage/v1/object/public/${CHARACTER_BUCKET}/`;

    if (
      imageUrl.origin !== projectUrl.origin ||
      !imageUrl.pathname.startsWith(expectedPrefix)
    ) {
      return null;
    }

    const encodedPath = imageUrl.pathname.slice(
      expectedPrefix.length,
    );

    const imagePath = decodeURIComponent(encodedPath);
    const segments = imagePath.split("/");

    if (
      segments.length < 2 ||
      segments[0] !== userId ||
      segments.some(
        (segment) =>
          !segment || segment === "." || segment === "..",
      )
    ) {
      return null;
    }

    return imagePath;
  } catch {
    return null;
  }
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
    return NextResponse.json(
      { error: "Invalid request." },
      { status: 400 },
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
    return NextResponse.json(
      { error: "Invalid request." },
      { status: 400 },
    );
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

export async function DELETE(request: Request) {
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
      return NextResponse.json(
        { error: "Invalid request." },
        { status: 400 },
      );
    }

    const id = (body as Record<string, unknown>).id;

    if (typeof id !== "string" || !UUID_PATTERN.test(id)) {
      return NextResponse.json(
        { error: "Character not found." },
        { status: 404 },
      );
    }

    const supabase = await createClient();

    // The creator check prevents deletion of other users'
    // characters and official characters with no creator.
    const { data: deletedCharacter, error } = await supabase
      .from("characters")
      .delete()
      .eq("id", id)
      .eq("creator_id", user.id)
      .select("id, avatar_url")
      .maybeSingle();

    if (error) {
      console.error("Could not delete character", error);

      return NextResponse.json(
        { error: "Could not delete the character." },
        { status: 500 },
      );
    }

    if (!deletedCharacter) {
      return NextResponse.json(
        { error: "Character not found or you do not own it." },
        { status: 404 },
      );
    }

    // Remove the portrait only after the database deletion succeeds.
    const imagePath = getOwnedCharacterImagePath(
      deletedCharacter.avatar_url,
      user.id,
    );

    if (imagePath) {
      const { error: storageError } = await supabase.storage
        .from(CHARACTER_BUCKET)
        .remove([imagePath]);

      if (storageError) {
        // The character is already deleted. Do not report the
        // whole operation as failed because only file cleanup failed.
        console.error(
          "Character was deleted, but its image could not be removed",
          storageError,
        );
      }
    }

    return NextResponse.json({
      id: deletedCharacter.id,
      success: true,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
