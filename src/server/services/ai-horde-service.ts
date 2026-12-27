
const HORDE_API_URL = "https://aihorde.net/api/v2";

const DEFAULT_TIMEOUT_MS = 180_000;
const MODEL_TIMEOUT_MS = 60_000;
const POLL_INTERVAL_MS = 2_000;
const REQUEST_TIMEOUT_MS = 12_000;
const GENERATION_STEPS = 20;

type HordeModel = {
  name: string;
  count?: number;
  queued?: number;
  eta?: number;
};

type HordeGeneration = {
  img?: string;
  model?: string;
  seed?: number;
  censored?: boolean;
};

type HordeCheckResponse = {
  done?: boolean;
  faulted?: boolean;
  queue_position?: number;
  wait_time?: number;
};

type HordeStatusResponse = HordeCheckResponse & {
  generations?: HordeGeneration[];
};

type GenerateHordeImageOptions = {
  prompt: string;
  width?: number;
  height?: number;
  isNsfw?: boolean;
  timeoutMs?: number;
};

export type HordeImageResult = {
  imageUrl: string;
  model: string;
  seed: number | undefined;
  provider: "ai-horde";
};

function getApiKey(): string {
  const apiKey = process.env.AI_HORDE_API_KEY?.trim();

  if (!apiKey) {
    throw new Error("AI_HORDE_API_KEY is not configured.");
  }

  return apiKey;
}

function getConfiguredModels(): string[] {
  const models = [
    process.env.AI_HORDE_MODEL_1,
    process.env.AI_HORDE_MODEL_2,
    process.env.AI_HORDE_MODEL_3,
  ]
    .map((model) => model?.trim())
    .filter((model): model is string => Boolean(model));

  const uniqueModels = [...new Set(models)];

  if (uniqueModels.length === 0) {
    throw new Error("No AI Horde models are configured.");
  }

  return uniqueModels;
}

function getHeaders(): HeadersInit {
  return {
    apikey: getApiKey(),
    "Content-Type": "application/json",
    "Client-Agent":
      process.env.AI_HORDE_CLIENT_AGENT?.trim() || "Fable:1.0",
  };
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs = REQUEST_TIMEOUT_MS,
): Promise<Response> {
  return fetch(url, {
    ...options,
    signal: AbortSignal.timeout(timeoutMs),
    cache: "no-store",
  });
}

async function readJson<T>(response: Response): Promise<T> {
  const body = await response.text();

  let data: unknown;

  try {
    data = JSON.parse(body);
  } catch {
    throw new Error(
      `AI Horde returned an invalid response (${response.status}).`,
    );
  }

  if (!response.ok) {
    const errorData = data as {
      message?: string;
      errors?: string[];
    };

    const message =
      errorData.message ||
      errorData.errors?.join(", ") ||
      `HTTP ${response.status}`;

    throw new Error(`AI Horde error: ${message}`);
  }

  return data as T;
}

async function getAvailableModels(): Promise<string[]> {
  const configuredModels = getConfiguredModels();

  const response = await fetchWithTimeout(
    `${HORDE_API_URL}/status/models`,
    {
      method: "GET",
      headers: getHeaders(),
    },
  );

  const availableModels =
    await readJson<HordeModel[]>(response);

  const onlineModelNames = new Set(
    availableModels
      .filter(
        (model) =>
          model.count !== undefined && model.count > 0,
      )
      .map((model) => model.name),
  );

  // Preserve the configured model priority.
  const matchingModels = configuredModels.filter(
    (model) => onlineModelNames.has(model),
  );

  if (matchingModels.length === 0) {
    throw new Error(
      "None of the configured AI Horde models currently have online workers.",
    );
  }

  return matchingModels;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function validateDimensions(
  width: number,
  height: number,
): void {
  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width < 512 ||
    height < 512 ||
    width > 1024 ||
    height > 1024 ||
    width % 64 !== 0 ||
    height % 64 !== 0
  ) {
    throw new Error(
      "Image dimensions must be multiples of 64 between 512 and 1024.",
    );
  }
}

async function submitGeneration(
  prompt: string,
  model: string,
  width: number,
  height: number,
  isNsfw: boolean,
): Promise<string> {
  const response = await fetchWithTimeout(
    `${HORDE_API_URL}/generate/async`,
    {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({
        prompt,
        params: {
          width,
          height,
          steps: GENERATION_STEPS,
          cfg_scale: 7,
          sampler_name: "k_euler",
          n: 1,
          karras: true,
          tiling: false,
        },
        // Only one model is submitted per attempt.
        models: [model],
        nsfw: isNsfw,
        censor_nsfw: false,
        trusted_workers: false,
        slow_workers: false,
        r2: true,
        shared: false,
        replacement_filter: true,
        dry_run: false,
      }),
    },
  );

  const data = await readJson<{ id?: string }>(response);

  if (!data.id) {
    throw new Error(
      `AI Horde did not return a generation ID for ${model}.`,
    );
  }

  return data.id;
}

async function checkGeneration(
  generationId: string,
): Promise<HordeCheckResponse> {
  const response = await fetchWithTimeout(
    `${HORDE_API_URL}/generate/check/${generationId}`,
    {
      method: "GET",
      headers: getHeaders(),
    },
  );

  return readJson<HordeCheckResponse>(response);
}

async function getGenerationResult(
  generationId: string,
): Promise<HordeStatusResponse> {
  const response = await fetchWithTimeout(
    `${HORDE_API_URL}/generate/status/${generationId}`,
    {
      method: "GET",
      headers: getHeaders(),
    },
  );

  return readJson<HordeStatusResponse>(response);
}

async function cancelGeneration(
  generationId: string,
): Promise<void> {
  try {
    await fetchWithTimeout(
      `${HORDE_API_URL}/generate/status/${generationId}`,
      {
        method: "DELETE",
        headers: getHeaders(),
      },
      5_000,
    );
  } catch (error) {
    console.warn(
      "[AI Horde] Could not cancel generation:",
      error instanceof Error ? error.message : error,
    );
  }
}

async function waitForGeneration(
  generationId: string,
  model: string,
  timeoutMs: number,
): Promise<HordeImageResult> {
  const startedAt = Date.now();

  while (Date.now() - startedAt < timeoutMs) {
    const status = await checkGeneration(generationId);

    if (status.faulted) {
      throw new Error(
        `AI Horde generation failed on ${model}.`,
      );
    }

    if (status.done) {
      const result =
        await getGenerationResult(generationId);

      if (result.faulted) {
        throw new Error(
          `AI Horde reported a failed generation on ${model}.`,
        );
      }

      const generation = result.generations?.find(
        (item) => item.img && !item.censored,
      );

      if (!generation?.img) {
        throw new Error(
          `AI Horde finished ${model} without returning an uncensored image.`,
        );
      }

      return {
        imageUrl: generation.img,
        model: generation.model || model,
        seed: generation.seed,
        provider: "ai-horde",
      };
    }

    const remainingTime =
      timeoutMs - (Date.now() - startedAt);

    await sleep(Math.min(POLL_INTERVAL_MS, remainingTime));
  }

  throw new Error(
    `${model} timed out after ${Math.round(timeoutMs / 1000)} seconds.`,
  );
}

export async function generateWithAiHorde({
  prompt,
  width = 768,
  height = 768,
  isNsfw = true,
  timeoutMs = DEFAULT_TIMEOUT_MS,
}: GenerateHordeImageOptions): Promise<HordeImageResult> {
  if (!prompt.trim()) {
    throw new Error("An image prompt is required.");
  }

  validateDimensions(width, height);

  if (
    !Number.isFinite(timeoutMs) ||
    timeoutMs <= 0 ||
    timeoutMs > 300_000
  ) {
    throw new Error("Invalid AI Horde timeout.");
  }

  const startedAt = Date.now();
  const models = await getAvailableModels();

  const perModelTimeout = Math.min(
    MODEL_TIMEOUT_MS,
    Math.max(1, Math.floor(timeoutMs / models.length)),
  );

  const failures: string[] = [];

  for (const model of models) {
    const remainingTime = timeoutMs - (Date.now() - startedAt);

    if (remainingTime <= 0) {
      break;
    }

    const attemptTimeout = Math.min(
      perModelTimeout,
      remainingTime,
    );

    let generationId: string | undefined;

    const modelStartedAt = Date.now();

    try {
      console.info(
        `[AI Horde] Trying model: ${model}`,
      );

      generationId = await submitGeneration(
        prompt.trim(),
        model,
        width,
        height,
        isNsfw,
      );

      const result = await waitForGeneration(
        generationId,
        model,
        attemptTimeout,
      );

      console.info(
        `[AI Horde] Success: ${model} (${Math.round(
          (Date.now() - modelStartedAt) / 1000,
        )}s)`,
      );

      return result;
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unknown generation error";

      failures.push(`${model}: ${message}`);

      console.warn(
        `[AI Horde] Model failed: ${model}. Moving to the next model.`,
        message,
      );

      if (generationId) {
        await cancelGeneration(generationId);
      }
    }
  }

  throw new Error(
    `All AI Horde models failed. ${failures.join(" | ")}`,
  );
}
