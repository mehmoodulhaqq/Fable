import {
  getCloudflareImageConfig,
  isCloudflareImageConfigured,
} from "@/lib/env";

const CLOUDFLARE_AI_ENDPOINT =
  "https://api.cloudflare.com/client/v4/accounts";
const MAX_PROMPT_LENGTH = 800;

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
    description.slice(0, MAX_PROMPT_LENGTH),
    "Centered composition, expressive, richly detailed, square profile picture, no text, no watermark.",
  ].join(" ");

  return prompt.slice(0, MAX_PROMPT_LENGTH + 200);
}

async function generateOne(
  prompt: string,
  config: NonNullable<ReturnType<typeof getCloudflareImageConfig>>,
): Promise<GeneratedImage> {
  const response = await fetch(
    `${CLOUDFLARE_AI_ENDPOINT}/${encodeURIComponent(config.accountId)}/ai/run/${config.model}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiToken}`,
      },
      body: JSON.stringify({
        prompt,
        steps: 4,
        seed: Math.floor(Math.random() * 1_000_000),
      }),
      signal: AbortSignal.timeout(60_000),
    },
  );

  if (!response.ok) {
    const detail = (await response.text()).slice(0, 300);
    console.error("Image generation request failed", response.status, detail);

    throw new ImageGenerationError(
      "The image service could not create an image.",
    );
  }

  const payload = (await response.json()) as CloudflareImageResponse;
  const image = payload.result?.image;

  if (!image) {
    console.error(
      "Image generation returned no image",
      payload.errors?.map((error) => error.message).join("; ") || "unknown",
    );

    throw new ImageGenerationError("The image service returned no image.");
  }

  return {
    data: image,
    mimeType: "image/jpeg",
  };
}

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
  const results = await Promise.allSettled(
    Array.from({ length: count }, () => generateOne(prompt, config)),
  );
  const images = results
    .filter(
      (result): result is PromiseFulfilledResult<GeneratedImage> =>
        result.status === "fulfilled",
    )
    .map((result) => result.value);

  if (images.length === 0) {
    const firstError = results.find(
      (result): result is PromiseRejectedResult => result.status === "rejected",
    );

    if (firstError?.reason instanceof ImageGenerationError) {
      throw firstError.reason;
    }

    throw new ImageGenerationError("The image service failed.");
  }

  return images;
}
