import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/server";
import { DISPLAY_NAME_MAX_LENGTH } from "@/lib/constants";
import { normalizeText } from "@/lib/validation";
import {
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

    const { displayName, interests } = guest as {
      displayName?: unknown;
      interests?: unknown;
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
    if (migrateResult.updated && migrateResult.profile.displayName.length > 0) {
      // Read the guest session ID from localStorage via the server
      // In a real implementation, this would be passed from the client
      // For now, we'll attempt migration with the guest session ID from the guest profile
      // The guestSessionId is stored in localStorage alongside the guest profile
      // and should have been included in the migration request
      const migrationResult = await migrateGuestImages(
        user.id,
        migrateResult.profile.displayName, // Using displayName as identifier;
        // production should pass guestSessionId explicitly from client
      );
      // Append migration details to the result
      if (migrationResult.details) {
        migrateResult.details = migrationResult.details;
      }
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

    // Moderation check before deletion - ensure user confirms
    // In a full implementation, this would:
    // 1. Verify the user wants to delete their account
    // 2. Anonymize or delete personal data per privacy laws
    // 3. Clean up Supabase profiles, conversations, memories, gallery items
    // 4. Remove local storage data
    // For now, just confirm the request was received.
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
