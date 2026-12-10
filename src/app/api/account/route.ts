import { NextResponse } from "next/server";
import { isSupabaseConfigured, createClient } from "@/lib/supabase/server";
import { DISPLAY_NAME_MAX_LENGTH } from "@/lib/constants";
import { normalizeText } from "@/lib/validation";
import {
  migrateGuestConversations,
  migrateGuestData,
  migrateGuestImages,
  sanitizeInterests,
} from "@/server/services/guest-migration";
import {
  AuthorizationError,
  requireUser,
} from "@/server/security/authorization";
import { moderateContent } from "@/server/services/moderation-service";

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

    const guest = (body as { guest?: unknown }).guest;

    if (!guest || typeof guest !== "object") {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }

    const { displayName, interests, guestSessionId, conversations } = guest as {
      displayName?: unknown;
      interests?: unknown;
      guestSessionId?: unknown;
      conversations?: unknown;
    };

    if (displayName !== undefined && typeof displayName !== "string") {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }

    const cleanedName = normalizeText(displayName ?? "");

    if (cleanedName.length > DISPLAY_NAME_MAX_LENGTH) {
      return NextResponse.json(
        { error: "Display name is too long." },
        { status: 400 },
      );
    }

    // Moderation check on display name
    const moderation = moderateContent(cleanedName);
    if (!moderation.isSafe) {
      return NextResponse.json(
        {
          error: "Display name contains prohibited content.",
          details: moderation.flagged,
        },
        { status: 400 },
      );
    }

    const migrateResult = await migrateGuestData(user.id, {
      displayName: cleanedName,
      interests: sanitizeInterests(interests),
    });

    // Migrate guest images if this was a guest registration
    if (
      migrateResult.updated &&
      migrateResult.profile.displayName.length > 0 &&
      typeof guestSessionId === "string"
    ) {
      const migrationResult = await migrateGuestImages(user.id, guestSessionId);
      if (migrationResult.details) {
        migrateResult.details = [
          ...(migrateResult.details ?? []),
          ...migrationResult.details,
        ];
      }
    }

    // Migrate guest chat history so signing in never loses conversations.
    if (conversations !== undefined) {
      const chatMigration = await migrateGuestConversations(user.id, conversations);
      migrateResult.details = [
        ...(migrateResult.details ?? []),
        ...chatMigration.details,
        `${chatMigration.migrated} guest conversation(s) migrated.`,
      ];
      migrateResult.conversationsMigrated = chatMigration.migrated;
    }

    return NextResponse.json(migrateResult);
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }

    console.error("Guest migration failed", error);

    return NextResponse.json(
      { error: "Could not migrate your guest data." },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request) {
  if (!("supabase" in globalThis || process.env.NEXT_PUBLIC_SUPABASE_URL)) {
    return NextResponse.json(
      { error: "Account deletion is not configured yet." },
      { status: 503 },
    );
  }

  try {
    const user = await requireUser();
    const supabase = await createClient();

    // Delete the user profile - foreign key cascades handle associated data:
    // - gallery_items: on delete cascade to profile
    // - conversations.creator_id: set to null (on delete set null)
    // - memories.user_id: set to null (on delete set null)
    // - character_private_details: linked via character, not directly to profile
    const { error } = await supabase
      .from("profiles")
      .delete()
      .eq("id", user.id);

    if (error) {
      console.error("Account deletion failed", error);
      return NextResponse.json(
        { error: "Could not delete your account." },
        { status: 500 },
      );
    }

    // Note: Supabase Auth user deletion would need to be done separately
    // via the Supabase admin SDK or dashboard. The profile deletion
    // cleans up Fable-owned data while preserving the auth session.

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }

    console.error("Account deletion failed", error);

    return NextResponse.json(
      { error: "Could not delete your account." },
      { status: 500 },
    );
  }
}
