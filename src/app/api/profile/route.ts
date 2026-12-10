import { NextResponse } from "next/server";

import { isSupabaseConfigured } from "@/lib/supabase/server";
import { AuthorizationError, requireUser } from "@/server/security/authorization";
import { updateMyProfile, type ProfileUpdate } from "@/server/services/social-service";

function badRequest(message: string) { return NextResponse.json({ error: message }, { status: 400 }); }

export async function PATCH(request: Request) {
  if (!isSupabaseConfigured()) return NextResponse.json({ error: "Profile storage is not configured yet." }, { status: 503 });

  try {
    const user = await requireUser();
    const body: unknown = await request.json().catch(() => null);
    if (!body || typeof body !== "object") return badRequest("Invalid profile.");

    const raw = body as Record<string, unknown>;
    const update: ProfileUpdate = {};
    if (raw.displayName !== undefined) { if (typeof raw.displayName !== "string") return badRequest("Display name must be text."); update.displayName = raw.displayName; }
    if (raw.username !== undefined) { if (raw.username !== null && typeof raw.username !== "string") return badRequest("Username must be text."); update.username = raw.username; }
    if (raw.description !== undefined) { if (raw.description !== null && typeof raw.description !== "string") return badRequest("Description must be text."); update.description = raw.description; }
    if (raw.avatarUrl !== undefined) return badRequest("Profile picture must use the picture upload.");

    const profile = await updateMyProfile(user.id, update);
    return NextResponse.json({ profile });
  } catch (error) {
    if (error instanceof AuthorizationError) return NextResponse.json({ error: error.message }, { status: error.status });
    const message = error instanceof Error ? error.message : "Could not save your profile.";
    const status = message.includes("not found") ? 404 : message.includes("Username") || message.includes("Display name") || message.includes("Description") || message.includes("1–40") ? 400 : 500;
    return NextResponse.json({ error: status === 500 ? "Could not save your profile." : message }, { status });
  }
}
