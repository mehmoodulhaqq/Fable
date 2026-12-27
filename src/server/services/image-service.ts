
import {
  getCloudflareImageConfig,
  isCloudflareImageConfigured,
} from "@/lib/env";

const CLOUDFLARE_AI_ENDPOINT =
  "https://api.cloudflare.com/client/v4/accounts";

const MAX_PROMPT_LENGTH = 800;
const MAX_CHAT_PROMPT_LENGTH = 1800;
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

function buildPrompt(description: string): string {
  const prompt = [
    "Character portrait for an AI roleplay character.",
    description.trim().slice(0, MAX_PROMPT_LENGTH),
    "Centered composition, expressive, richly detailed, square profile picture, no text, no watermark.",
  ].join(" ");

  return prompt.slice(0, MAX_PROMPT_LENGTH + 200);
}

/**
 * Builds a general-purpose prompt for images requested in chat.
 * Unlike character images, these prompts are not restricted to portraits.
 */
function buildChatImagePrompt(description: string): string {
  return description.trim().slice(0, MAX_CHAT_PROMPT_LENGTH);
}

function getCloudflareErrorMessage(payload: CloudflareImageResponse): string {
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
  const endpoint =
    `${CLOUDFLARE_AI_ENDPOINT}/` +
    `${encodeURIComponent(config.accountId)}/ai/run/${config.model}`;

  let response: Response;

  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiToken}`,
      },
      body: JSON.stringify({
        prompt,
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
 * Generates one general-purpose image for a chat conversation.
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

  const prompt = buildChatImagePrompt(description);

  if (!prompt) {
    throw new ImageGenerationError(
      "Please provide a description for the image.",
      502,
    );
  }

  return generateOne(prompt, config);
}

/**
 * Generates character portrait variations.
 * Existing character image generation behavior is preserved.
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
