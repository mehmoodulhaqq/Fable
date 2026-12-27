
import {
  getCloudflareImageConfig,
  isCloudflareImageConfigured,
} from "@/lib/env";

const CLOUDFLARE_AI_ENDPOINT =
  "https://api.cloudflare.com/client/v4/accounts";

const AI_HORDE_API_ENDPOINT = "https://aihorde.net/api/v2";

const MAX_PROMPT_LENGTH = 800;
const MAX_CHAT_PROMPT_LENGTH = 1800;

// Cloudflare FLUX accepts a maximum of 2,048 prompt characters.
const MAX_PROVIDER_PROMPT_LENGTH = 2048;
const MAX_CHAT_FINAL_PROMPT_LENGTH = 2000;

const REQUEST_TIMEOUT_MS = 60_000;

// AI Horde is only used as a conversation-image fallback.
const HORDE_IMAGE_TIMEOUT_MS = 45_000;
const HORDE_CLEANUP_TIMEOUT_MS = 1_000;
const HORDE_POLL_INTERVAL_MS = 2_000;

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

export type ChatImageProvider = "cloudflare" | "ai-horde";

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

interface HordeModel {
  name?: string;
  count?: number;
}

interface HordeSubmitResponse {
  id?: string;
  message?: string;
}

interface HordeCheckResponse {
  done?: boolean;
  faulted?: boolean;
  is_possible?: boolean;
  message?: string;
}

interface HordeGeneration {
  img?: string;
  model?: string;
  seed?: string | number;
}

interface HordeStatusResponse {
  done?: boolean;
  faulted?: boolean;
  generations?: HordeGeneration[];
  message?: string;
}

interface HordeConfig {
  apiKey: string;
  clientAgent: string;
  models: string[];
}

export function isImageGenerationConfigured(): boolean {
  return isCloudflareImageConfigured();
}

/**
 * Cloudflare is required for chat image generation.
 * AI Horde is strictly a fallback, never the primary provider.
 */
export function isChatImageGenerationConfigured(): boolean {
  return isCloudflareImageConfigured();
}

function getHordeConfig(): HordeConfig | null {
  const apiKey = process.env.AI_HORDE_API_KEY?.trim();

  const models = [
    process.env.AI_HORDE_MODEL_1,
    process.env.AI_HORDE_MODEL_2,
    process.env.AI_HORDE_MODEL_3,
  ]
    .map((model) => model?.trim() ?? "")
    .filter(Boolean);

  if (!apiKey || models.length === 0) {
    return null;
  }

  return {
    apiKey,
    clientAgent:
      process.env.AI_HORDE_CLIENT_AGENT?.trim() || "Fable:1.0",
    models,
  };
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
 * Builds the shared visual prompt for chat image providers.
 * Both providers receive the same prepared prompt.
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

function getHordeHeaders(config: HordeConfig): HeadersInit {
  return {
    apikey: config.apiKey,
    "Client-Agent": config.clientAgent,
    "Content-Type": "application/json",
  };
}

async function readHordeJson<T>(
  response: Response,
  description: string,
): Promise<T> {
  const responseText = await response.text();

  let payload: unknown;

  try {
    payload = JSON.parse(responseText);
  } catch {
    throw new ImageGenerationError(
      `AI Horde returned an invalid response while ${description}.`,
    );
  }

  if (!response.ok) {
    const message =
      payload &&
      typeof payload === "object" &&
      "message" in payload &&
      typeof payload.message === "string"
        ? payload.message
        : `HTTP ${response.status}`;

    console.error(
      `AI Horde request failed while ${description}`,
      response.status,
      message,
    );

    throw new ImageGenerationError(
      `AI Horde could not complete the image request: ${message}`,
      response.status === 429 || response.status >= 500
        ? 503
        : 502,
    );
  }

  return payload as T;
}

function getHordeRemainingTime(deadline: number): number {
  const remaining = deadline - Date.now();

  if (remaining <= 0) {
    throw new ImageGenerationError(
      "AI Horde is taking too long to generate this image. Please try again.",
      503,
    );
  }

  return remaining;
}

async function fetchHordeWithDeadline(
  input: string,
  init: RequestInit,
  deadline: number,
  maximumTimeout = 15_000,
): Promise<Response> {
  const timeout = Math.min(
    maximumTimeout,
    getHordeRemainingTime(deadline),
  );

  return fetch(input, {
    ...init,
    signal: AbortSignal.timeout(timeout),
    cache: "no-store",
  });
}

/**
 * Only submit models configured in the environment that currently
 * have at least one online worker.
 */
async function getAvailableHordeModels(
  config: HordeConfig,
  deadline: number,
): Promise<string[]> {
  let response: Response;

  try {
    response = await fetchHordeWithDeadline(
      `${AI_HORDE_API_ENDPOINT}/status/models`,
      {
        method: "GET",
        headers: getHordeHeaders(config),
      },
      deadline,
    );
  } catch (error) {
    if (error instanceof ImageGenerationError) {
      throw error;
    }

    console.error("Could not retrieve AI Horde model availability", error);

    throw new ImageGenerationError(
      "AI Horde is currently unavailable. Please try again.",
      503,
    );
  }

  const models = await readHordeJson<HordeModel[]>(
    response,
    "checking available models",
  );

  if (!Array.isArray(models)) {
    throw new ImageGenerationError(
      "AI Horde returned an invalid model list.",
    );
  }

  const availableNames = new Set(
    models
      .filter(
        (model) =>
          typeof model.name === "string" &&
          Number(model.count ?? 0) > 0,
      )
      .map((model) => model.name as string),
  );

  return config.models.filter((model) =>
    availableNames.has(model),
  );
}

async function downloadHordeImage(
  imageValue: string,
  deadline: number,
): Promise<GeneratedImage> {
  if (!imageValue.trim()) {
    throw new ImageGenerationError(
      "AI Horde returned an empty image.",
    );
  }

  // Support data URLs if the API or storage configuration returns one.
  const dataUrlMatch = imageValue.match(
    /^data:(image\/[a-zA-Z0-9.+-]+);base64,([\s\S]+)$/,
  );

  if (dataUrlMatch) {
    return {
      mimeType: dataUrlMatch[1],
      data: dataUrlMatch[2],
    };
  }

  // Support raw base64 responses as well.
  if (
    !imageValue.startsWith("https://") &&
    !imageValue.startsWith("http://")
  ) {
    return {
      data: imageValue,
      mimeType: "image/webp",
    };
  }

  let response: Response;

  try {
    response = await fetchHordeWithDeadline(
      imageValue,
      { method: "GET" },
      deadline,
      30_000,
    );
  } catch (error) {
    if (error instanceof ImageGenerationError) {
      throw error;
    }

    console.error("Could not download the AI Horde image", error);

    throw new ImageGenerationError(
      "AI Horde generated an image, but it could not be downloaded.",
      503,
    );
  }

  if (!response.ok) {
    throw new ImageGenerationError(
      "AI Horde generated an image, but its download failed.",
    );
  }

  const contentLength = Number(
    response.headers.get("content-length") ?? 0,
  );

  if (contentLength > 15 * 1024 * 1024) {
    throw new ImageGenerationError(
      "The generated image is too large to save.",
    );
  }

  const imageBuffer = Buffer.from(await response.arrayBuffer());

  if (imageBuffer.length === 0) {
    throw new ImageGenerationError(
      "AI Horde returned an empty image file.",
    );
  }

  if (imageBuffer.length > 15 * 1024 * 1024) {
    throw new ImageGenerationError(
      "The generated image is too large to save.",
    );
  }

  const contentType =
    response.headers.get("content-type")?.split(";")[0]?.trim() ?? "";

  const mimeType = contentType.startsWith("image/")
    ? contentType
    : "image/webp";

  return {
    data: imageBuffer.toString("base64"),
    mimeType,
  };
}

async function generateWithHorde(
  prompt: string,
  config: HordeConfig,
): Promise<GeneratedImage> {
  // Reserve a short cleanup window for best-effort cancellation.
  const deadline =
    Date.now() +
    HORDE_IMAGE_TIMEOUT_MS -
    HORDE_CLEANUP_TIMEOUT_MS;

  const cleanPrompt = limitPromptLength(
    prompt,
    MAX_PROVIDER_PROMPT_LENGTH,
  );

  if (!cleanPrompt) {
    throw new ImageGenerationError(
      "Please provide a description for the image.",
    );
  }

  const availableModels = await getAvailableHordeModels(
    config,
    deadline,
  );

  if (availableModels.length === 0) {
    throw new ImageGenerationError(
      "None of your configured AI Horde models currently have online workers. Please try again later.",
      503,
    );
  }

  let submitResponse: Response;

  try {
    submitResponse = await fetchHordeWithDeadline(
      `${AI_HORDE_API_ENDPOINT}/generate/async`,
      {
        method: "POST",
        headers: getHordeHeaders(config),
        body: JSON.stringify({
          prompt: cleanPrompt,
          models: availableModels,
          params: {
            width: 1024,
            height: 768,
            steps: 25,
            n: 1,
            cfg_scale: 7,
          },
          nsfw: true,
          censor_nsfw: false,
          r2: true,
        }),
      },
      deadline,
      30_000,
    );
  } catch (error) {
    if (error instanceof ImageGenerationError) {
      throw error;
    }

    console.error("Could not submit the AI Horde image request", error);

    throw new ImageGenerationError(
      "AI Horde could not be reached. Please try again.",
      503,
    );
  }

  const submission = await readHordeJson<HordeSubmitResponse>(
    submitResponse,
    "submitting the image request",
  );

  if (!submission.id) {
    throw new ImageGenerationError(
      submission.message ||
        "AI Horde did not accept the image request.",
      503,
    );
  }

  const requestId = submission.id;
  let completed = false;

  while (Date.now() < deadline) {
    const remaining = deadline - Date.now();

    await new Promise((resolve) =>
      setTimeout(
        resolve,
        Math.min(HORDE_POLL_INTERVAL_MS, remaining),
      ),
    );

    if (Date.now() >= deadline) {
      break;
    }

    let checkResponse: Response;

    try {
      checkResponse = await fetchHordeWithDeadline(
        `${AI_HORDE_API_ENDPOINT}/generate/check/${encodeURIComponent(requestId)}`,
        {
          method: "GET",
          headers: getHordeHeaders(config),
        },
        deadline,
      );
    } catch (error) {
      if (error instanceof ImageGenerationError) {
        throw error;
      }

      console.error("Could not check AI Horde generation status", error);

      throw new ImageGenerationError(
        "AI Horde's generation status could not be checked.",
        503,
      );
    }

    const check = await readHordeJson<HordeCheckResponse>(
      checkResponse,
      "checking image generation status",
    );

    if (check.faulted) {
      throw new ImageGenerationError(
        check.message ||
          "AI Horde could not generate this image.",
      );
    }

    if (check.done) {
      completed = true;
      break;
    }

    if (check.is_possible === false) {
      throw new ImageGenerationError(
        "No AI Horde workers can currently fulfill this image request.",
        503,
      );
    }
  }

  if (!completed) {
    // Do not leave an unfinished job running after Fable stops waiting.
    try {
      await fetch(
        `${AI_HORDE_API_ENDPOINT}/generate/status/${encodeURIComponent(requestId)}`,
        {
          method: "DELETE",
          headers: getHordeHeaders(config),
          signal: AbortSignal.timeout(HORDE_CLEANUP_TIMEOUT_MS),
        },
      );
    } catch {
      // The request may already have expired or completed.
    }

    throw new ImageGenerationError(
      "AI Horde is taking too long to generate this image. Please try again.",
      503,
    );
  }

  let statusResponse: Response;

  try {
    statusResponse = await fetchHordeWithDeadline(
      `${AI_HORDE_API_ENDPOINT}/generate/status/${encodeURIComponent(requestId)}`,
      {
        method: "GET",
        headers: getHordeHeaders(config),
      },
      deadline,
      20_000,
    );
  } catch (error) {
    if (error instanceof ImageGenerationError) {
      throw error;
    }

    console.error("Could not retrieve the AI Horde image", error);

    throw new ImageGenerationError(
      "AI Horde completed the request, but the image could not be retrieved.",
      503,
    );
  }

  const status = await readHordeJson<HordeStatusResponse>(
    statusResponse,
    "retrieving the generated image",
  );

  if (status.faulted) {
    throw new ImageGenerationError(
      status.message || "AI Horde could not generate this image.",
    );
  }

  const generatedImage = status.generations?.find(
    (generation) =>
      typeof generation.img === "string" &&
      generation.img.length > 0,
  );

  if (!generatedImage?.img) {
    throw new ImageGenerationError(
      "AI Horde finished the request but did not return an image.",
    );
  }

  return downloadHordeImage(generatedImage.img, deadline);
}

/**
 * Generates one chat image with the requested provider.
 * The caller is responsible for provider selection and fallback.
 */
export async function generateChatImageWithProvider(
  description: string,
  provider: ChatImageProvider,
): Promise<GeneratedImage> {
  const cleanDescription = description.trim();

  if (!cleanDescription) {
    throw new ImageGenerationError(
      "Please provide a description for the image.",
    );
  }

  const prompt = buildChatImagePrompt(cleanDescription);

  if (provider === "cloudflare") {
    const config = getCloudflareImageConfig();

    if (!config) {
      throw new ImageGenerationError(
        "Cloudflare image generation is not configured.",
        503,
      );
    }

    return generateOne(prompt, config);
  }

  const hordeConfig = getHordeConfig();

  if (!hordeConfig) {
    throw new ImageGenerationError(
      "AI Horde image generation is not configured.",
      503,
    );
  }

  return generateWithHorde(prompt, hordeConfig);
}

/**
 * Generates Gallery image variations using Cloudflare only.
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
 * Generates character portrait variations using Cloudflare only.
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
