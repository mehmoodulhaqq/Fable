
import { getGeminiConfig, type GeminiThinkingLevel } from "@/lib/env";

const GEMINI_ENDPOINT =
  "https://generativelanguage.googleapis.com/v1beta/models";

const ATTEMPT_TIMEOUT_MS = 30_000;

export class GeminiError extends Error {
  readonly status: 400 | 502 | 503;

  constructor(message: string, status: 400 | 502 | 503 = 503) {
    super(message);
    this.name = "GeminiError";
    this.status = status;
  }
}

export interface GeminiTextRequest {
  prompt: string;
  systemInstruction?: string;
  temperature?: number;
  maxOutputTokens?: number;
  thinkingLevel?: GeminiThinkingLevel | null;
  firstTokenTimeoutMs?: number;
  streamInactivityTimeoutMs?: number;
  /** Cancel the request and stop falling back. */
  signal?: AbortSignal;
}

export interface GeminiTextResult {
  text: string;
  /** The model that produced the response. */
  model: string;
}

interface GeminiResponse {
  candidates?: {
    content?: {
      parts?: {
        text?: string;
      }[];
    };
    finishReason?: string;
  }[];
  promptFeedback?: {
    blockReason?: string;
  };
  error?: {
    code?: number;
    message?: string;
  };
}

class TemporaryGeminiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TemporaryGeminiError";
  }
}

export function isRetryableStatus(status: number): boolean {
  return status === 408 || status === 425 || status === 429 || status >= 500;
}

export function buildGeminiRequestBody(
  request: GeminiTextRequest,
  prompt: string,
): Record<string, unknown> {
  const body: Record<string, unknown> = {
    contents: [{ role: "user", parts: [{ text: prompt }] }],
  };

  if (request.systemInstruction?.trim()) {
    body.systemInstruction = {
      parts: [{ text: request.systemInstruction.trim() }],
    };
  }

  const generationConfig: Record<string, unknown> = {};

  if (request.temperature !== undefined) {
    generationConfig.temperature = request.temperature;
  }

  if (request.maxOutputTokens !== undefined) {
    generationConfig.maxOutputTokens = request.maxOutputTokens;
  }

  if (request.thinkingLevel) {
    generationConfig.thinkingConfig = {
      thinkingLevel: request.thinkingLevel,
    };
  }

  if (Object.keys(generationConfig).length > 0) {
    body.generationConfig = generationConfig;
  }

  return body;
}

interface AttemptTimeoutOptions {
  initialTimeoutMs?: number;
  inactivityTimeoutMs?: number;
}

/**
 * Creates a request timeout and forwards external cancellation.
 *
 * The initial timeout protects the connection/request startup.
 * refreshTimeout() can then use a separate timeout for stream inactivity.
 */
export function createAttemptSignal(
  signal?: AbortSignal,
  options: AttemptTimeoutOptions = {},
) {
  const controller = new AbortController();

  const initialTimeoutMs =
    options.initialTimeoutMs ?? ATTEMPT_TIMEOUT_MS;

  const inactivityTimeoutMs =
    options.inactivityTimeoutMs ?? ATTEMPT_TIMEOUT_MS;

  let timedOut = false;
  let timer: ReturnType<typeof setTimeout>;

  const startTimer = (timeoutMs: number) => {
    clearTimeout(timer);

    timer = setTimeout(() => {
      timedOut = true;

      controller.abort(
        new DOMException("Gemini request timed out.", "TimeoutError"),
      );
    }, timeoutMs);
  };

  const forwardAbort = () => {
    controller.abort(signal?.reason);
  };

  startTimer(initialTimeoutMs);

  if (signal?.aborted) {
    forwardAbort();
  } else {
    signal?.addEventListener("abort", forwardAbort, { once: true });
  }

  return {
    signal: controller.signal,

    timedOut() {
      return timedOut;
    },

    refreshTimeout(timeoutMs = inactivityTimeoutMs) {
      if (!controller.signal.aborted) {
        startTimer(timeoutMs);
      }
    },

    cleanup() {
      clearTimeout(timer);
      signal?.removeEventListener("abort", forwardAbort);
    },
  };
}

function readText(payload: GeminiResponse): string {
  return (payload.candidates?.[0]?.content?.parts ?? [])
    .map((part) => part.text ?? "")
    .join("")
    .trim();
}

function handleProviderError(
  model: string,
  code: number | undefined,
  message: string,
): never {
  if (code !== undefined && isRetryableStatus(code)) {
    throw new TemporaryGeminiError(
      `${model} returned ${code}: ${message}`,
    );
  }

  console.error("Gemini returned an error", {
    model,
    code,
    message,
  });

  throw new GeminiError(
    "The AI service could not process that request.",
    502,
  );
}

async function requestModel(
  model: string,
  apiKey: string,
  request: GeminiTextRequest,
  prompt: string,
): Promise<string> {
  const attempt = createAttemptSignal(request.signal);

  try {
    const body = buildGeminiRequestBody(request, prompt);

    let response: Response;

    try {
      response = await fetch(
        `${GEMINI_ENDPOINT}/${encodeURIComponent(model)}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey,
          },
          body: JSON.stringify(body),
          signal: attempt.signal,
        },
      );
    } catch (error) {
      if (request.signal?.aborted) {
        throw error;
      }

      if (attempt.timedOut()) {
        throw new TemporaryGeminiError(`${model} timed out.`);
      }

      throw new TemporaryGeminiError(
        `${model} could not be reached: ${
          error instanceof Error ? error.message : "Unknown network error"
        }`,
      );
    }

    if (!response.ok) {
      const detail = (await response.text()).slice(0, 300);

      if (isRetryableStatus(response.status)) {
        throw new TemporaryGeminiError(
          `${model} returned ${response.status}: ${detail}`,
        );
      }

      console.error("Gemini rejected the request", {
        status: response.status,
        model,
        detail,
      });

      throw new GeminiError(
        "The AI service could not process that request.",
        502,
      );
    }

    let payload: GeminiResponse | null;

    try {
      payload = (await response.json()) as GeminiResponse;
    } catch (error) {
      if (request.signal?.aborted) {
        throw error;
      }

      if (attempt.timedOut()) {
        throw new TemporaryGeminiError(`${model} timed out.`);
      }

      throw new TemporaryGeminiError(
        `${model} returned an invalid response.`,
      );
    }

    if (!payload || typeof payload !== "object") {
      throw new TemporaryGeminiError(
        `${model} returned an invalid response.`,
      );
    }

    if (payload.error) {
      handleProviderError(
        model,
        payload.error.code,
        payload.error.message ?? "Unknown Gemini error.",
      );
    }

    const text = readText(payload);

    if (text) {
      return text;
    }

    const finishReason = payload.candidates?.[0]?.finishReason;

    if (payload.promptFeedback?.blockReason || finishReason === "SAFETY") {
      throw new GeminiError(
        "That request was blocked by the AI service. Try rephrasing it.",
        400,
      );
    }

    console.warn("Gemini returned no generated text", {
      model,
      candidateCount: payload.candidates?.length ?? 0,
      finishReason: finishReason ?? null,
      blockReason: payload.promptFeedback?.blockReason ?? null,
    });

    throw new TemporaryGeminiError(
      `${model} returned an empty response.`,
    );
  } finally {
    attempt.cleanup();
  }
}

/**
 * Generates text with Gemini, falling back to the next configured model on
 * temporary failures, rate limits and timeouts. Invalid requests and
 * credentials fail immediately.
 */
export async function generateGeminiText(
  request: GeminiTextRequest,
): Promise<GeminiTextResult> {
  const prompt = request.prompt?.trim() ?? "";

  if (!prompt) {
    throw new GeminiError("A prompt is required.", 400);
  }

  const config = getGeminiConfig();

  if (!config) {
    throw new GeminiError("AI is not configured yet.", 503);
  }

  const effectiveRequest: GeminiTextRequest = {
    ...request,
    thinkingLevel:
      request.thinkingLevel === undefined
        ? config.thinkingLevel
        : request.thinkingLevel,
  };

  let lastError: Error | null = null;

  for (const model of config.models) {
    if (request.signal?.aborted) {
      request.signal.throwIfAborted();
    }

    const attemptStartedAt = Date.now();

    try {
      const text = await requestModel(
        model,
        config.apiKey,
        effectiveRequest,
        prompt,
      );

      console.info("Gemini model completed", {
        model,
        durationMs: Date.now() - attemptStartedAt,
      });

      return { text, model };
    } catch (error) {
      const durationMs = Date.now() - attemptStartedAt;

      if (error instanceof GeminiError) {
        console.warn("Gemini model failed", {
          model,
          durationMs,
          status: error.status,
        });

        throw error;
      }

      if (request.signal?.aborted) {
        request.signal.throwIfAborted();
      }

      lastError =
        error instanceof Error ? error : new Error(String(error));

      console.warn("Gemini model failed", {
        model,
        durationMs,
        error: lastError.message,
      });
    }
  }

  console.error("All Gemini models failed", lastError?.message);

  throw new GeminiError(
    "The AI service is temporarily unavailable. Please try again.",
    503,
  );
}
