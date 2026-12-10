import type { GeminiTextRequest } from "@/server/services/gemini-service";
import {
  buildGeminiRequestBody,
  createAttemptSignal,
  GeminiError,
  isRetryableStatus,
} from "@/server/services/gemini-service";
import { getGeminiConfig } from "@/lib/env";

const STREAM_ENDPOINT =
  "https://generativelanguage.googleapis.com/v1beta/models";

export interface StreamEvent {
  text: string;
  model: string;
}

interface SseCandidatePart {
  text?: string;
}

interface SseCandidate {
  content?: {
    parts?: SseCandidatePart[];
  };
}

interface SseEvent {
  candidates?: SseCandidate[];
}

/** Temporary per-model failure: try the next model. */
class TemporaryStreamError extends Error {}

function isAbortError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    (error as { name?: string }).name === "AbortError"
  );
}

function parseSseData(data: string): SseEvent | null {
  try {
    return JSON.parse(data) as SseEvent;
  } catch {
    return null;
  }
}

async function* streamModel(
  model: string,
  apiKey: string,
  options: GeminiTextRequest,
  prompt: string,
): AsyncGenerator<StreamEvent> {
  const attempt = createAttemptSignal(options.signal);

  let response: Response;

  try {
    const url = `${STREAM_ENDPOINT}/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`;
    const body = buildGeminiRequestBody(options, prompt);

    response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify(body),
      signal: attempt.signal,
    });
  } catch (error) {
    attempt.cleanup();

    if (options.signal?.aborted) {
      throw error;
    }

    if (attempt.signal.aborted) {
      throw new TemporaryStreamError(`${model} timed out.`);
    }

    throw new TemporaryStreamError(
      `${model} could not be reached: ${(error as Error).message}`,
    );
  }

  try {
    if (!response.ok) {
      const detail = (await response.text()).slice(0, 300);

      if (isRetryableStatus(response.status)) {
        throw new TemporaryStreamError(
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

    if (!response.body) {
      throw new GeminiError(
        "The AI service returned no response stream.",
        502,
      );
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let sawChunk = false;

    try {
      while (true) {
        const { done, value } = await reader.read();

        if (done) {
          break;
        }

        buffer += decoder.decode(value, { stream: true });

        let index: number;

        while ((index = buffer.indexOf("\n\n")) !== -1) {
          const block = buffer.slice(0, index);
          buffer = buffer.slice(index + 2);

          for (const line of block.split("\n")) {
            if (!line.startsWith("data: ")) {
              continue;
            }

            const data = line.slice("data: ".length).trim();

            if (!data) {
              continue;
            }

            const event = parseSseData(data);

            if (!event) {
              continue;
            }

            for (const candidate of event.candidates ?? []) {
              for (const part of candidate.content?.parts ?? []) {
                if (part.text) {
                  sawChunk = true;
                  yield { text: part.text, model };
                }
              }
            }
          }
        }
      }
    } finally {
      attempt.cleanup();
    }

    if (!sawChunk) {
      throw new GeminiError("The AI service returned no text.", 502);
    }
  } finally {
    attempt.cleanup();
  }
}

/**
 * Streams Gemini text, falling back to the next configured model on
 * temporary failures. Invalid requests and credentials fail immediately.
 */
export async function* streamGeminiText(
  options: GeminiTextRequest,
): AsyncGenerator<StreamEvent> {
  const prompt = options.prompt?.trim() ?? "";

  if (!prompt) {
    throw new GeminiError("A prompt is required.", 400);
  }

  const config = getGeminiConfig();

  if (!config) {
    throw new GeminiError("AI is not configured yet.", 503);
  }

  for (const model of config.models) {
    if (options.signal?.aborted) {
      options.signal.throwIfAborted();
    }

    let emittedText = false;

    try {
      for await (const event of streamModel(
        model,
        config.apiKey,
        options,
        prompt,
      )) {
        emittedText = true;
        yield event;
      }

      return;
    } catch (error) {
      // Never switch models after the user has already received
      // part of a response. That would mix two generated answers.
      if (emittedText) {
        throw error;
      }

      if (error instanceof GeminiError) {
        throw error;
      }

      if (options.signal?.aborted) {
        options.signal.throwIfAborted();
      }

      if (isAbortError(error)) {
        throw error;
      }

      console.warn(
        `Gemini model ${model} stream failed`,
        error instanceof Error ? error.message : error,
      );
    }
  }

  throw new GeminiError(
    "The AI service is temporarily unavailable. Please try again.",
    503,
  );
}
