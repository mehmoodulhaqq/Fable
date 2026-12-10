import { getGeminiConfig } from "@/lib/env";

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

  if (
    request.temperature !== undefined ||
    request.maxOutputTokens !== undefined
  ) {
    body.generationConfig = {
      ...(request.temperature !== undefined
        ? { temperature: request.temperature }
        : {}),
      ...(request.maxOutputTokens !== undefined
        ? { maxOutputTokens: request.maxOutputTokens }
        : {}),
    };
  }

  return body;
}

export function createAttemptSignal(signal?: AbortSignal) {
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort(new Error("Gemini request timed out"));
  }, ATTEMPT_TIMEOUT_MS);
  const forwardAbort = () => controller.abort(signal?.reason);

  signal?.addEventListener("abort", forwardAbort, { once: true });

  return {
    signal: controller.signal,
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

async function requestModel(
  model: string,
  apiKey: string,
  request: GeminiTextRequest,
  prompt: string,
): Promise<string> {
  const attempt = createAttemptSignal(request.signal);

  try {
    const body: Record<string, unknown> = {
      contents: [{ role: "user", parts: [{ text: prompt }] }],
    };

    if (request.systemInstruction?.trim()) {
      body.systemInstruction = {
        parts: [{ text: request.systemInstruction.trim() }],
      };
    }

    if (
      request.temperature !== undefined ||
      request.maxOutputTokens !== undefined
    ) {
      body.generationConfig = {
        ...(request.temperature !== undefined
          ? { temperature: request.temperature }
          : {}),
        ...(request.maxOutputTokens !== undefined
          ? { maxOutputTokens: request.maxOutputTokens }
          : {}),
      };
    }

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

      if (attempt.signal.aborted) {
        throw new TemporaryGeminiError(`${model} timed out.`);
      }

      throw new TemporaryGeminiError(
        `${model} could not be reached: ${(error as Error).message}`,
      );
    }

    if (!response.ok) {
      const detail = (await response.text()).slice(0, 300);

      if (isRetryableStatus(response.status)) {
        throw new TemporaryGeminiError(
          `${model} returned ${response.status}: ${detail}`,
        );
      }

      console.error(
        "Gemini rejected the request",
        response.status,
        model,
        detail,
      );

      throw new GeminiError(
        "The AI service could not process that request.",
        502,
      );
    }

    const payload = (await response.json().catch(() => null)) as
      | GeminiResponse
      | null;

    if (!payload) {
      throw new TemporaryGeminiError(`${model} returned an invalid response.`);
    }

    if (payload.error) {
      if (
        payload.error.code !== undefined &&
        isRetryableStatus(payload.error.code)
      ) {
        throw new TemporaryGeminiError(
          `${model} returned ${payload.error.code}: ${payload.error.message ?? ""}`,
        );
      }

      console.error("Gemini returned an error", model, payload.error.message);

      throw new GeminiError(
        "The AI service could not process that request.",
        502,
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

    throw new GeminiError("The AI service returned an empty response.", 502);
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

  let lastError: Error | null = null;

  for (const model of config.models) {
    if (request.signal?.aborted) {
      request.signal.throwIfAborted();
    }

    try {
      const text = await requestModel(model, config.apiKey, request, prompt);

      return { text, model };
    } catch (error) {
      if (error instanceof GeminiError) {
        throw error;
      }

      if (request.signal?.aborted) {
        request.signal.throwIfAborted();
      }

      lastError = error as Error;
      console.warn(`Gemini model ${model} failed`, lastError.message);
    }
  }

  console.error("All Gemini models failed", lastError?.message);

  throw new GeminiError(
    "The AI service is temporarily unavailable. Please try again.",
    503,
  );
}
