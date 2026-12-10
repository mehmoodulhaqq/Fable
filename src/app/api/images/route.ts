import { NextResponse } from "next/server";
import {
  CHARACTER_IMAGE_PROMPT_MAX_LENGTH,
  CHARACTER_IMAGE_VARIATIONS,
} from "@/lib/constants";
import { isSupabaseConfigured } from "@/lib/supabase/server";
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
} from "@/server/services/media-service";

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Image storage is not configured yet." },
      { status: 503 },
    );
  }

  try {
    const user = await requireUser();
    const contentType = request.headers.get("content-type") ?? "";

    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      const file = form.get("file");

      if (!(file instanceof File)) {
        return NextResponse.json(
          { error: "Choose an image to upload." },
          { status: 400 },
        );
      }

      const url = await uploadCharacterImage(user.id, file);

      return NextResponse.json({ url });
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
