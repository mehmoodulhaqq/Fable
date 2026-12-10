import { NextResponse } from "next/server";
import { DISPLAY_NAME_MAX_LENGTH } from "@/lib/constants";
import { normalizeText } from "@/lib/validation";
import {
  migrateGuestData,
  sanitizeInterests,
} from "@/server/services/guest-migration";
import {
  AuthorizationError,
  requireUser,
} from "@/server/security/authorization";

export async function POST(request: Request) {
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

  try {
    const user = await requireUser();
    const result = await migrateGuestData(user.id, {
      displayName: cleanedName,
      interests: sanitizeInterests(interests),
    });

    return NextResponse.json(result);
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
