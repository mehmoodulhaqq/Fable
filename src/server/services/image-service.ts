
import {
  getCloudflareImageConfig,
  isCloudflareImageConfigured,
} from "@/lib/env";

const CLOUDFLARE_AI_ENDPOINT =
  "https://api.cloudflare.com/client/v4/accounts";

const MAX_PROMPT_LENGTH = 800;
const MAX_CHAT_PROMPT_LENGTH = 1800;

// Cloudflare FLUX accepts a maximum of 2,048 prompt characters.
// Keep chat prompts below that limit to leave a safety margin.
const MAX_PROVIDER_PROMPT_LENGTH = 2048;
const MAX_CHAT_FINAL_PROMPT_LENGTH = 2000;

const REQUEST_TIMEOUT_MS = 60_000;

export class ImageGenerationError extends Error {
  readonly status: 502 | 503;

  constructor(message: string, status: 502 | 503 = 502) {
    super(message);
    this.name = "ImageGenerationError";
    this.status = status;
  }
}

export interface GeneratedImage {
  data: string;
  mimeType: string;
}

export type GalleryImageOrientation = "portrait" | "landscape";

interface CloudflareImageResponse {
  result?: {
    image?: string;
  };
  success?: boolean;
  errors?: {
    code?: number;
    message?: string;
  }[];
}

export function isImageGenerationConfigured(): boolean {
  return isCloudflareImageConfigured();
}

function limitPromptLength(
  prompt: string,
  maximumLength: number,
): string {
  return Array.from(prompt.trim())
    .slice(0, maximumLength)
    .join("")
    .trim();
}

function buildPrompt(description: string): string {
  const prompt = [
    "Character portrait for an AI roleplay character.",
    description.trim().slice(0, MAX_PROMPT_LENGTH),
    "Centered composition, expressive, richly detailed, square profile picture, no text, no watermark.",
  ].join(" ");

  return prompt.slice(0, MAX_PROMPT_LENGTH + 200);
}

function buildGalleryImagePrompt(
  description: string,
  orientation: GalleryImageOrientation,
): string {
  const composition =
    orientation === "portrait"
      ? "Portrait orientation, vertical composition, 3:4 aspect ratio. Keep the main subject well-framed with suitable space above and below."
      : "Landscape orientation, horizontal composition, 4:3 aspect ratio. Use a wide cinematic composition with suitable space on both sides.";

  return [
    description.trim().slice(0, MAX_CHAT_PROMPT_LENGTH),
    composition,
    "High quality, visually rich, carefully composed, no text, no watermark.",
  ].join(" ");
}

/**
 * Builds a landscape image prompt for chat.
 * Uses the same composition pipeline as Gallery, with additional
 * visual direction that complements Fable's dark, crimson-accented style.
 */
function buildChatImagePrompt(description: string): string {
  const galleryPrompt = buildGalleryImagePrompt(
    description,
    "landscape",
  );

  const completePrompt = [
    galleryPrompt,
    "Create a beautiful, polished, professional visual with a cinematic atmosphere.",
    "Use rich, vivid but tasteful colors, deep atmospheric shadows, elegant contrast, and refined lighting.",
    "Use detailed environments, expressive subjects, intentional framing, and a visually engaging composition.",
    "The result should feel stylish, immersive, and premium, with subtle dark tones and rich crimson-compatible accents where appropriate.",
    "Avoid dull, washed-out, muddy, flat, oversaturated, or generic stock-image aesthetics.",
    "Keep the scene coherent and visually balanced. No captions, lettering, logos, or watermarks.",
  ].join(" ");

  // Apply the limit after adding every styling instruction.
  return limitPromptLength(
    completePrompt,
    MAX_CHAT_FINAL_PROMPT_LENGTH,
  );
}

function getCloudflareErrorMessage(
  payload: CloudflareImageResponse,
): string {
  return (
    payload.errors
      ?.map((error) => {
        const code = error.code ? ` (${error.code})` : "";
        return `${error.message ?? "Unknown Cloudflare error"}${code}`;
      })
      .join("; ") || "No additional error details were provided."
  );
}

async function generateOne(
  prompt: string,
  config: NonNullable<ReturnType<typeof getCloudflareImageConfig>>,
): Promise<GeneratedImage> {
  const cleanPrompt = prompt.trim();

  if (!cleanPrompt) {
    throw new ImageGenerationError(
      "Please provide a description for the image.",
    );
  }

  // Final safety check: never send an oversized prompt to Cloudflare,
  // even if another prompt builder is changed in the future.
  const safePrompt = limitPromptLength(
    cleanPrompt,
    MAX_PROVIDER_PROMPT_LENGTH,
  );

  const endpoint =
    `${CLOUDFLARE_AI_ENDPOINT}/` +
    `${encodeURIComponent(config.accountId)}/ai/run/${config.model}`;

  let response: Response;

  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        // The API token stays on the server and is never returned
        // to the browser or included in application logs.
        Authorization: `Bearer ${config.apiToken}`,
      },
      body: JSON.stringify({
        prompt: safePrompt,
        steps: 4,
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    console.error("Cloudflare image request could not be completed", error);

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
    console.error(
      "Cloudflare returned an invalid image response",
      response.status,
      responseText.slice(0, 500),
    );

    throw new ImageGenerationError(
      "The image service returned an invalid response.",
    );
  }

  if (!response.ok || payload.success === false) {
    const detail = getCloudflareErrorMessage(payload);

    console.error(
      "Cloudflare image generation failed",
      response.status,
      detail,
    );

    const isTemporaryFailure =
      response.status === 429 || response.status >= 500;

    throw new ImageGenerationError(
      isTemporaryFailure
        ? "The image service is temporarily busy. Please try again."
        : "The image service could not create an image. Check the server configuration.",
      isTemporaryFailure ? 503 : 502,
    );
  }

  const image = payload.result?.image;

  if (!image || typeof image !== "string") {
    console.error(
      "Cloudflare image response did not contain an image",
      getCloudflareErrorMessage(payload),
    );

    throw new ImageGenerationError(
      "The image service did not return an image.",
    );
  }

  return {
    data: image,
    mimeType: "image/jpeg",
  };
}

/**
 * Generates one landscape image for a chat conversation.
 */
export async function generateChatImage(
  description: string,
): Promise<GeneratedImage> {
  const config = getCloudflareImageConfig();

  if (!config) {
    throw new ImageGenerationError(
      "Image generation is not configured yet.",
      503,
    );
  }

  const cleanDescription = description.trim();

  if (!cleanDescription) {
    throw new ImageGenerationError(
      "Please provide a description for the image.",
    );
  }

  const prompt = buildChatImagePrompt(cleanDescription);

  return generateOne(prompt, config);
}

/**
 * Generates Gallery image variations.
 * Portrait creates four variations; landscape creates two.
 */
export async function generateGalleryImages(
  description: string,
  orientation: GalleryImageOrientation,
): Promise<GeneratedImage[]> {
  const config = getCloudflareImageConfig();

  if (!config) {
    throw new ImageGenerationError(
      "Image generation is not configured yet.",
      503,
    );
  }

  const cleanDescription = description.trim();

  if (!cleanDescription) {
    throw new ImageGenerationError(
      "Please provide a description for the image.",
    );
  }

  const prompt = buildGalleryImagePrompt(
    cleanDescription,
    orientation,
  );

  const requestedCount = orientation === "portrait" ? 4 : 2;

  const images: GeneratedImage[] = [];
  const errors: unknown[] = [];

  // Generate sequentially to reduce Cloudflare rate-limit failures.
  for (let index = 0; index < requestedCount; index += 1) {
    try {
      const image = await generateOne(prompt, config);
      images.push(image);
    } catch (error) {
      errors.push(error);

      console.error(
        `Gallery image variation ${index + 1} failed`,
        error,
      );
    }
  }

  if (images.length === 0) {
    const firstError = errors[0];

    if (firstError instanceof ImageGenerationError) {
      throw firstError;
    }

    throw new ImageGenerationError(
      "The image service failed to generate images. Please try again.",
    );
  }

  return images;
}

/**
 * Generates character portrait variations.
 * Character profile images remain visually centered through the prompt.
 */
export async function generateCharacterImages(
  description: string,
  count = 4,
): Promise<GeneratedImage[]> {
  const config = getCloudflareImageConfig();

  if (!config) {
    throw new ImageGenerationError(
      "Image generation is not configured yet.",
      503,
    );
  }

  const prompt = buildPrompt(description);
  const requestedCount = Math.min(
    4,
    Math.max(1, Math.floor(count)),
  );

  const images: GeneratedImage[] = [];
  const errors: unknown[] = [];

  // Generate sequentially to avoid sending several requests to
  // Cloudflare at the same time and triggering rate limits.
  for (let index = 0; index < requestedCount; index += 1) {
    try {
      const image = await generateOne(prompt, config);
      images.push(image);
    } catch (error) {
      errors.push(error);

      console.error(
        `Character image variation ${index + 1} failed`,
        error,
      );
    }
  }

  if (images.length === 0) {
    const firstError = errors[0];

    if (firstError instanceof ImageGenerationError) {
      throw firstError;
    }

    throw new ImageGenerationError(
      "The image service failed to generate images. Please try again.",
    );
  }

  return images;
}
