
import { NextResponse } from "next/server";

import {
  CHARACTER_IMAGE_PROMPT_MAX_LENGTH,
  CHARACTER_IMAGE_VARIATIONS,
} from "@/lib/constants";
import { getCloudflareImageConfig } from "@/lib/env";
import { isSupabaseConfigured } from "@/lib/supabase/server";
import {
  AuthorizationError,
  requireUser,
} from "@/server/security/authorization";
import {
  addGalleryItem,
  addGalleryItems,
  deleteGalleryItem,
  getGalleryItemDownload,
} from "@/server/services/gallery-service";
import {
  generateCharacterImages,
  generateGalleryImages,
  ImageGenerationError,
  isImageGenerationConfigured,
} from "@/server/services/image-service";
import {
  addAssistantMessage,
  getConversation,
} from "@/server/services/conversation-service";
import {
  MediaError,
  getGalleryObjectPath,
  generateSignedUrl,
  uploadCharacterImage,
  uploadGeneratedCharacterImage,
  uploadGeneratedGalleryImage,
} from "@/server/services/media-service";

const CHAT_IMAGE_PREFIX = "fable-image:";
const CHAT_IMAGE_PROMPT_MAX_LENGTH = 800;
const GALLERY_IMAGE_PROMPT_MAX_LENGTH = 1800;
const CLOUDFLARE_AI_ENDPOINT =
  "https://api.cloudflare.com/client/v4/accounts";

interface CloudflareImageResponse {
  result?: { image?: string };
  success?: boolean;
  errors?: { message?: string }[];
}

function createImageMessageContent(prompt: string, imagePath: string) {
  return `${CHAT_IMAGE_PREFIX}${JSON.stringify({
    prompt,
    imagePath,
  })}`;
}

function parseImageMessage(content: string): {
  prompt: string;
  imagePath: string;
} | null {
  if (!content.startsWith(CHAT_IMAGE_PREFIX)) {
    return null;
  }

  try {
    const value = JSON.parse(
      content.slice(CHAT_IMAGE_PREFIX.length),
    ) as Record<string, unknown>;

    if (
      typeof value.prompt !== "string" ||
      typeof value.imagePath !== "string"
    ) {
      return null;
    }

    return {
      prompt: value.prompt,
      imagePath: value.imagePath,
    };
  } catch {
    return null;
  }
}

async function generateChatImage(prompt: string): Promise<string> {
  const config = getCloudflareImageConfig();

  if (!config) {
    throw new ImageGenerationError(
      "Image generation is not configured yet.",
      503,
    );
  }

  let response: Response;

  try {
    response = await fetch(
      `${CLOUDFLARE_AI_ENDPOINT}/${encodeURIComponent(
        config.accountId,
      )}/ai/run/${config.model}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${config.apiToken}`,
        },
        body: JSON.stringify({
          prompt,
          steps: 4,
        }),
        signal: AbortSignal.timeout(60_000),
      },
    );
  } catch {
    throw new ImageGenerationError(
      "The image service could not be reached. Please try again.",
      503,
    );
  }

  const responseText = await response.text();

  let payload: CloudflareImageResponse;

  try {
    payload = JSON.parse(responseText) as CloudflareImageResponse;
  } catch {
    throw new ImageGenerationError(
      "The image service returned an invalid response.",
    );
  }

  if (!response.ok || payload.success === false) {
    console.error("Chat image generation failed", {
      status: response.status,
      errors: payload.errors,
    });

    throw new ImageGenerationError(
      response.status === 429 || response.status >= 500
        ? "The image service is temporarily busy. Please try again."
        : "The image service could not create an image.",
      response.status === 429 || response.status >= 500 ? 503 : 502,
    );
  }

  if (!payload.result?.image) {
    throw new ImageGenerationError(
      "The image service did not return an image.",
    );
  }

  return payload.result.image;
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
      const user = await requireUser();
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
      body && typeof body === "object"
        ? (body as Record<string, unknown>)
        : {};

    const user = await requireUser();

    // Delete an image from the user's Gallery.
    if (payload.action === "delete-gallery") {
      const id =
        typeof payload.id === "string" ? payload.id.trim() : "";

      if (!id) {
        return NextResponse.json(
          { error: "An image ID is required." },
          { status: 400 },
        );
      }

      const deleted = await deleteGalleryItem(user.id, id);

      if (!deleted) {
        return NextResponse.json(
          { error: "Image not found in your Gallery." },
          { status: 404 },
        );
      }

      return NextResponse.json({ success: true });
    }

    // Download an image securely through the server.
    if (payload.action === "download-gallery") {
      const id =
        typeof payload.id === "string" ? payload.id.trim() : "";

      if (!id) {
        return NextResponse.json(
          { error: "An image ID is required." },
          { status: 400 },
        );
      }

      const image = await getGalleryItemDownload(user.id, id);

      if (!image) {
        return NextResponse.json(
          { error: "Image not found in your Gallery." },
          { status: 404 },
        );
      }

      return new Response(new Uint8Array(image.buffer), {
        status: 200,
        headers: {
          "Content-Type": image.contentType,
          "Content-Disposition": `attachment; filename="fable-image-${id}.${image.extension}"`,
          "Content-Length": String(image.buffer.length),
          "Cache-Control": "private, no-store",
        },
      });
    }

    // Dedicated Gallery image generation.
    if (payload.action === "generate-gallery") {
      const prompt =
        typeof payload.prompt === "string"
          ? payload.prompt.trim()
          : "";

      const orientation =
        payload.orientation === "portrait" ||
        payload.orientation === "landscape"
          ? payload.orientation
          : null;

      if (prompt.length < 10) {
        return NextResponse.json(
          { error: "Please provide a more detailed image prompt." },
          { status: 400 },
        );
      }

      if (prompt.length > GALLERY_IMAGE_PROMPT_MAX_LENGTH) {
        return NextResponse.json(
          {
            error: `Image prompts must be ${GALLERY_IMAGE_PROMPT_MAX_LENGTH} characters or fewer.`,
          },
          { status: 400 },
        );
      }

      if (!orientation) {
        return NextResponse.json(
          { error: "Choose portrait or landscape orientation." },
          { status: 400 },
        );
      }

      if (!isImageGenerationConfigured()) {
        return NextResponse.json(
          { error: "Image generation is not configured yet." },
          { status: 503 },
        );
      }

      const generatedImages = await generateGalleryImages(
        prompt,
        orientation,
      );

      const uploadResults = await Promise.allSettled(
        generatedImages.map((image) =>
          uploadGeneratedGalleryImage(
            user.id,
            image.data,
            image.mimeType,
          ),
        ),
      );

      const galleryUrls = uploadResults
        .filter(
          (result): result is PromiseFulfilledResult<string> =>
            result.status === "fulfilled",
        )
        .map((result) => result.value);

      if (galleryUrls.length === 0) {
        const firstFailure = uploadResults.find(
          (result): result is PromiseRejectedResult =>
            result.status === "rejected",
        );

        if (firstFailure?.reason instanceof MediaError) {
          throw firstFailure.reason;
        }

        throw new MediaError("Could not save the generated images.");
      }

      try {
        await addGalleryItems(user.id, galleryUrls);
      } catch (error) {
        console.error(
          "Could not register generated images in Gallery",
          error,
        );

        throw new MediaError(
          "The images were generated but could not be saved to Gallery.",
          503,
        );
      }

      return NextResponse.json({
        images: galleryUrls.map((url) => ({ url })),
        orientation,
      });
    }

    if (payload.action === "generate-chat") {
      const prompt =
        typeof payload.prompt === "string"
          ? payload.prompt.trim()
          : "";

      const conversationId =
        typeof payload.conversationId === "string"
          ? payload.conversationId.trim()
          : "";

      if (prompt.length < 10) {
        return NextResponse.json(
          { error: "Please provide a more detailed image prompt." },
          { status: 400 },
        );
      }

      if (prompt.length > CHAT_IMAGE_PROMPT_MAX_LENGTH) {
        return NextResponse.json(
          {
            error: `Image prompts must be ${CHAT_IMAGE_PROMPT_MAX_LENGTH} characters or fewer.`,
          },
          { status: 400 },
        );
      }

      if (!conversationId) {
        return NextResponse.json(
          { error: "A conversation is required." },
          { status: 400 },
        );
      }

      const conversation = await getConversation(
        user.id,
        conversationId,
      );

      if (!conversation) {
        return NextResponse.json(
          { error: "Conversation not found." },
          { status: 404 },
        );
      }

      if (!isImageGenerationConfigured()) {
        return NextResponse.json(
          { error: "Image generation is not configured yet." },
          { status: 503 },
        );
      }

      const generatedImage = await generateChatImage(prompt);

      const galleryUrl = await uploadGeneratedGalleryImage(
        user.id,
        generatedImage,
        "image/jpeg",
      );

      const imagePath = getGalleryObjectPath(galleryUrl);

      if (!imagePath || !imagePath.startsWith(`${user.id}/`)) {
        throw new MediaError(
          "Could not save the generated image.",
          503,
        );
      }

      try {
        await addGalleryItem(user.id, galleryUrl);
      } catch (error) {
        console.error(
          "Could not register chat image in Gallery",
          error,
        );

        throw new MediaError(
          "The image was generated but could not be saved to Gallery.",
          503,
        );
      }

      const savedMessage = await addAssistantMessage(
        conversation.id,
        createImageMessageContent(prompt, imagePath),
      );

      return NextResponse.json({
        message: savedMessage,
        imageUrl: galleryUrl,
        imagePath,
      });
    }

    if (payload.action === "resolve-chat") {
      const conversationId =
        typeof payload.conversationId === "string"
          ? payload.conversationId.trim()
          : "";

      const imagePath =
        typeof payload.imagePath === "string"
          ? payload.imagePath.trim()
          : "";

      if (!conversationId || !imagePath) {
        return NextResponse.json(
          { error: "An image and conversation are required." },
          { status: 400 },
        );
      }

      if (!imagePath.startsWith(`${user.id}/`)) {
        return NextResponse.json(
          { error: "Image not found." },
          { status: 404 },
        );
      }

      const conversation = await getConversation(
        user.id,
        conversationId,
      );

      if (!conversation) {
        return NextResponse.json(
          { error: "Conversation not found." },
          { status: 404 },
        );
      }

      const belongsToConversation = conversation.messages.some(
        (message) => {
          const image = parseImageMessage(message.content);
          return image?.imagePath === imagePath;
        },
      );

      if (!belongsToConversation) {
        return NextResponse.json(
          { error: "Image not found in this conversation." },
          { status: 404 },
        );
      }

      const imageUrl = await generateSignedUrl(imagePath);

      return NextResponse.json({ imageUrl });
    }

    if (payload.action !== "generate") {
      return NextResponse.json(
        { error: "Unsupported image action." },
        { status: 400 },
      );
    }

    const prompt =
      typeof payload.prompt === "string" ? payload.prompt.trim() : "";

    if (prompt.length < 10) {
      return NextResponse.json(
        {
          error:
            "Describe the character's appearance in a little more detail.",
        },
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

    const uploadResults = await Promise.allSettled(
      generated.map(async (image) => {
        const [characterResult, galleryResult] =
          await Promise.allSettled([
            uploadGeneratedCharacterImage(
              user.id,
              image.data,
              image.mimeType,
            ),
            uploadGeneratedGalleryImage(
              user.id,
              image.data,
              image.mimeType,
            ),
          ]);

        if (characterResult.status === "rejected") {
          throw characterResult.reason;
        }

        return {
          url: characterResult.value,
          galleryUrl:
            galleryResult.status === "fulfilled"
              ? galleryResult.value
              : null,
        };
      }),
    );

    const successfulUploads = uploadResults
      .filter(
        (
          result,
        ): result is PromiseFulfilledResult<{
          url: string;
          galleryUrl: string | null;
        }> => result.status === "fulfilled",
      )
      .map((result) => result.value);

    const urls = successfulUploads.map((result) => result.url);

    if (urls.length === 0) {
      const firstFailure = uploadResults.find(
        (result): result is PromiseRejectedResult =>
          result.status === "rejected",
      );

      if (firstFailure?.reason instanceof MediaError) {
        throw firstFailure.reason;
      }

      throw new MediaError("Could not save the generated images.");
    }

    const galleryUrls = successfulUploads
      .map((result) => result.galleryUrl)
      .filter((url): url is string => Boolean(url));

    for (const galleryUrl of galleryUrls) {
      try {
        await addGalleryItem(user.id, galleryUrl);
      } catch (error) {
        console.error(
          "Could not register generated image in Gallery",
          error,
        );
      }
    }

    return NextResponse.json({
      images: urls.map((url) => ({ url })),
    });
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
