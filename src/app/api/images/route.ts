import { NextResponse } from "next/server";
import {
  CHARACTER_IMAGE_PROMPT_MAX_LENGTH,
  CHARACTER_IMAGE_VARIATIONS,
} from "@/lib/constants";
import { isSupabaseConfigured } from "@/lib/supabase/server";
import { cookies } from "next/headers";
import {
  AuthorizationError,
  requireUser,
} from "@/server/security/authorization";
import {
  generateCharacterImages,
  ImageGenerationError,
  isImageGenerationConfigured,
} from "@/server/services/image-service";
import {
  MediaError,
  uploadCharacterImage,
  uploadGeneratedCharacterImage,
  uploadGuestCharacterImage,
} from "@/server/services/media-service";

const GUEST_UPLOAD_RATE_LIMIT = 5; // max 5 guest uploads per 30-second window

// Simple in-memory rate limit store per session ID
// Note: In production, use a persistent store (Redis) shared across server instances
const guestUploadCounts: Record<string, { count: number; resetAt: number }> = {};

function checkGuestRateLimit(guestSessionId: string): { allowed: boolean; remaining: number; resetAt: number } {
  const now = Date.now();
  const record = guestUploadCounts[guestSessionId];

  if (!record) {
    // First upload from this session - allow and set reset time
    guestUploadCounts[guestSessionId] = {
      count: 1,
      resetAt: now + 1000 * 30, // 30 seconds
    };
    return { allowed: true, remaining: GUEST_UPLOAD_RATE_LIMIT - 1, resetAt: guestUploadCounts[guestSessionId].resetAt };
  }

  if (now >= record.resetAt) {
    // Reset the counter after the window
    guestUploadCounts[guestSessionId] = {
      count: 1,
      resetAt: now + 1000 * 30,
    };
    return { allowed: true, remaining: GUEST_UPLOAD_RATE_LIMIT - 1, resetAt: guestUploadCounts[guestSessionId].resetAt };
  }

  // Within the window - track count
  guestUploadCounts[guestSessionId].count++;
  return {
    allowed: guestUploadCounts[guestSessionId].count <= GUEST_UPLOAD_RATE_LIMIT,
    remaining: GUEST_UPLOAD_RATE_LIMIT - guestUploadCounts[guestSessionId].count,
    resetAt: record.resetAt,
  };
}

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Image storage is not configured yet." },
      { status: 503 },
    );
  }

  try {
    const contentType = request.headers.get("content-type") ?? "";

    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      const rawFile = form.get("file");

      if (!(rawFile instanceof File)) {
        return NextResponse.json(
          { error: "Choose an image to upload." },
          { status: 400 },
        );
      }

      const file = rawFile;
      // Check if this is a guest upload (no username field = guest)
      const usernameField = form.get("username");
      if (usernameField && typeof usernameField === "string" && usernameField.trim()) {
        // Authenticated user upload
        const user = await requireUser();
        const url = await uploadCharacterImage(user.id, file);

        return NextResponse.json({ url });
      } else {
        // Guest upload - no auth required
        // Validate guest session cookie first
        const cookieStore = await cookies();
        const guestSessionCookie = cookieStore.get("fable_guest_session");

        if (!guestSessionCookie) {
          return NextResponse.json(
            { error: "Guest session required. Sign in or start a new guest session." },
            { status: 401 },
          );
        }

        // Verify the session is still valid (basic check - cookie exists)
        // In a production system, would validate signature/expiry server-side
        const guestSessionId = guestSessionCookie.value;

        // Check rate limit
        const rateLimit = checkGuestRateLimit(guestSessionId);
        if (!rateLimit.allowed) {
          return NextResponse.json(
            { error: `Too many guest uploads. Maximum ${GUEST_UPLOAD_RATE_LIMIT} uploads per 30 seconds.` },
            { status: 429 },
          );
        }

        // Proceed with guest upload
        const { url, guestSessionId: returnedSessionId } = await uploadGuestCharacterImage(
          null,
          file,
          guestSessionId, // Pass cookie-based session ID for correct storage path
        );

        // Update the in-memory rate limit store with the returned session ID
        // (ensure consistency if the returned ID differs from the cookie value)
        if (guestSessionId && rateLimit.allowed) {
          guestUploadCounts[guestSessionId] = {
            count: (guestUploadCounts[guestSessionId]?.count ?? 0) + 1,
            resetAt: rateLimit.resetAt,
          };
        }

        return NextResponse.json({ url, guestSessionId: returnedSessionId });
      }
    }

    const body: unknown = await request.json().catch(() => null);
    const payload =
      body && typeof body === "object" ? (body as Record<string, unknown>) : {};
    const prompt =
      typeof payload.prompt === "string" ? payload.prompt.trim() : "";

    if (payload.action !== "generate") {
      return NextResponse.json(
        { error: "Unsupported image action." },
        { status: 400 },
      );
    }

    if (prompt.length < 10) {
      return NextResponse.json(
        { error: "Describe the character's appearance in a little more detail." },
        { status: 400 },
      );
    }

    if (prompt.length > CHARACTER_IMAGE_PROMPT_MAX_LENGTH) {
      return NextResponse.json(
        {
          error: `Appearance descriptions must be ${CHARACTER_IMAGE_PROMPT_MAX_LENGTH} characters or fewer.`,
        },
        { status: 400 },
      );
    }

    if (!isImageGenerationConfigured()) {
      return NextResponse.json(
        { error: "Image generation is not configured yet." },
        { status: 503 },
      );
    }

    const generated = await generateCharacterImages(
      prompt,
      CHARACTER_IMAGE_VARIATIONS,
    );
    const user = await requireUser();
    const urls = await Promise.all(
      generated.map((image) =>
        uploadGeneratedCharacterImage(user.id, image.data, image.mimeType),
      ),
    );

    return NextResponse.json({ images: urls.map((url) => ({ url })) });
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }

    if (
      error instanceof ImageGenerationError ||
      error instanceof MediaError
    ) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }

    console.error("Image request failed", error);

    return NextResponse.json(
      { error: "Could not process the image." },
      { status: 500 },
    );
  }
}