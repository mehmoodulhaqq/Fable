import { NextResponse } from "next/server";

import { isSupabaseConfigured } from "@/lib/supabase/server";
import { requireUser } from "@/server/security/authorization";
import { uploadCharacterImage, MediaError } from "@/server/services/media-service";
import { setMyAvatarUrl } from "@/server/services/social-service";

function errorResponse(error: unknown, status = 500, message = "Could not update your profile picture.") {
  if (error instanceof MediaError) return NextResponse.json({ error: error.message }, { status: error.status });
  const knownStatus = error && typeof error === "object" && "status" in error ? (error as { status?: unknown }).status : null;
  if (typeof knownStatus === "number" && knownStatus >= 400 && knownStatus <= 599) return NextResponse.json({ error: error instanceof Error ? error.message : message }, { status: knownStatus });
  return NextResponse.json({ error: message }, { status });
}

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) return NextResponse.json({ error: "Image storage is not configured yet." }, { status: 503 });

  try {
    const user = await requireUser();
    const contentType = request.headers.get("content-type") ?? "";
    if (!contentType.includes("multipart/form-data")) return NextResponse.json({ error: "Choose an image to upload." }, { status: 400 });

    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return NextResponse.json({ error: "Choose an image to upload." }, { status: 400 });

    // Reuse Fable's server-validated owner-scoped upload: PNG/JPEG/WebP, 5 MB, magic bytes.
    const uploadedUrl = await uploadCharacterImage(user.id, file);
    const avatarUrl = await setMyAvatarUrl(user.id, uploadedUrl);
    return NextResponse.json({ avatarUrl });
  } catch (error) { return errorResponse(error); }
}

export async function DELETE() {
  if (!isSupabaseConfigured()) return NextResponse.json({ error: "Image storage is not configured yet." }, { status: 503 });
  try { const user = await requireUser(); await setMyAvatarUrl(user.id, null); return NextResponse.json({ avatarUrl: null }); } catch (error) { return errorResponse(error); }
}
