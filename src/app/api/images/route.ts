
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
  addGalleryItem,
  addGalleryItems,
  deleteGalleryItem,
  getGalleryItemDownload,
} from "@/server/services/gallery-service";
import {
  generateCharacterImages,
  generateChatImageWithProvider,
  generateGalleryImages,
  ImageGenerationError,
  isChatImageGenerationConfigured,
  isImageGenerationConfigured,
  type ChatImageProvider,
} from "@/server/services/image-service";
import {
  addAssistantMessage,
  addUserMessage,
  getConversation,
} from "@/server/services/conversation-service";
import {
  getCharacterForChat,
  getCharacterPromptDetails,
} from "@/server/services/character-service";
import {
  generateConversationVisualPrompt,
} from "@/server/services/image-context-service";
import { GeminiError } from "@/server/services/gemini-service";
import {
  MediaError,
  getGalleryObjectPath,
  generateSignedUrl,
  uploadCharacterImage,
  uploadGeneratedCharacterImage,
  uploadGeneratedGalleryImage,
} from "@/server/services/media-service";

const CHAT_IMAGE_PREFIX = "fable-image:";
const CHAT_USER_MESSAGE_MAX_LENGTH = 4000;
const GALLERY_IMAGE_PROMPT_MAX_LENGTH = 1800;

function createImageMessageContent(
  prompt: string,
  imagePath: string,
  userRequest: string,
) {
  return `${CHAT_IMAGE_PREFIX}${JSON.stringify({
    prompt,
    imagePath,
    userRequest,
  })}`;
}

function parseImageMessage(content: string): {
  prompt: string;
  imagePath: string;
  userRequest?: string;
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
      userRequest:
        typeof value.userRequest === "string"
          ? value.userRequest
          : undefined,
    };
  } catch {
    return null;
  }
}

/**
 * Counts previous /imagine commands in this conversation.
 *
 * The current request is saved before generation starts, so failed
 * provider attempts also count toward the next provider selection.
 */
function getNextChatImageProvider(
  conversationMessages: {
    role: string;
    content: string;
  }[],
): {
  preferred: ChatImageProvider;
  fallback: ChatImageProvider;
  requestNumber: number;
} {
  const previousRequests = conversationMessages.filter(
    (message) =>
      message.role === "user" &&
      /^\/imagine(?:\s+[\s\S]*)?$/i.test(message.content.trim()),
  ).length;

  const requestNumber = previousRequests + 1;

  const preferred: ChatImageProvider =
    requestNumber % 2 === 1 ? "cloudflare" : "ai-horde";

  return {
    preferred,
    fallback:
      preferred === "cloudflare" ? "ai-horde" : "cloudflare",
    requestNumber,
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

    // Generate one landscape image inside the current conversation.
    if (payload.action === "generate-chat") {
      const userRequest =
        typeof payload.userMessage === "string"
          ? payload.userMessage.trim()
          : "";

      const conversationId =
        typeof payload.conversationId === "string"
          ? payload.conversationId.trim()
          : "";

      if (
        !userRequest ||
        userRequest.length > CHAT_USER_MESSAGE_MAX_LENGTH ||
        !/^\/imagine(?:\s+[\s\S]*)?$/i.test(userRequest)
      ) {
        return NextResponse.json(
          { error: "A valid /imagine message is required." },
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

      if (!isChatImageGenerationConfigured()) {
        return NextResponse.json(
          { error: "No chat image provider is configured." },
          { status: 503 },
        );
      }

      const character = await getCharacterForChat(
        conversation.characterId,
      );

      if (!character) {
        return NextResponse.json(
          { error: "The character for this conversation could not be found." },
          { status: 404 },
        );
      }

      const characterDetails = await getCharacterPromptDetails(
        conversation.characterId,
        user.id,
        character,
      );

      // Determine the provider from this conversation's previous
      // /imagine requests. The first request uses Cloudflare.
      const providerSelection = getNextChatImageProvider(
        conversation.messages,
      );

      // Save the command before prompt preparation or image generation.
      // This means failed attempts still advance the alternation.
      const savedUserMessage = await addUserMessage(
        user.id,
        conversation.id,
        userRequest,
      );

      // Remove the command itself. An empty result is valid:
      // Gemini will choose a scene using the recent conversation.
      const userInstruction = userRequest
        .replace(/^\/imagine\b/i, "")
        .trim();

      // Gemini prompt preparation remains unchanged.
      const visualPrompt = await generateConversationVisualPrompt({
        character,
        characterDetails,
        conversationMessages: conversation.messages,
        userInstruction,
      });

      let generatedImage;

      try {
        generatedImage = await generateChatImageWithProvider(
          visualPrompt,
          providerSelection.preferred,
        );
      } catch (preferredError) {
        console.error(
          `Chat image provider ${providerSelection.preferred} failed. Trying ${providerSelection.fallback}.`,
          preferredError,
        );

        try {
          generatedImage = await generateChatImageWithProvider(
            visualPrompt,
            providerSelection.fallback,
          );
        } catch (fallbackError) {
          console.error(
            `Chat image fallback provider ${providerSelection.fallback} also failed.`,
            fallbackError,
          );

          throw fallbackError;
        }
      }

      const galleryUrl = await uploadGeneratedGalleryImage(
        user.id,
        generatedImage.data,
        generatedImage.mimeType,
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

      // Store the final Gemini-generated visual prompt with the image.
      const savedMessage = await addAssistantMessage(
        conversation.id,
        createImageMessageContent(
          visualPrompt,
          imagePath,
          userRequest,
        ),
      );

      return NextResponse.json({
        userMessage: savedUserMessage,
        message: savedMessage,
        imageUrl: galleryUrl,
        imagePath,
        provider: providerSelection.preferred,
        requestNumber: providerSelection.requestNumber,
      });
    }

    // Resolve a saved conversation image to a temporary signed URL.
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

    // Character creation image generation remains unchanged.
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

    if (error instanceof GeminiError) {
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
