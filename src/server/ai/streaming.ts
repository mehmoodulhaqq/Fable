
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

const DEFAULT_FIRST_TOKEN_TIMEOUT_MS = 12_000;
const DEFAULT_STREAM_INACTIVITY_TIMEOUT_MS = 30_000;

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
  finishReason?: string;
}

interface SseEvent {
  candidates?: SseCandidate[];
  promptFeedback?: {
    blockReason?: string;
  };
  error?: {
    code?: number;
    message?: string;
  };
}

class TemporaryStreamError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TemporaryStreamError";
  }
}

function isAbortError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    ((error as { name?: string }).name === "AbortError" ||
      (error as { name?: string }).name === "TimeoutError")
  );
}

function parseSseData(data: string): SseEvent | null {
  try {
    return JSON.parse(data) as SseEvent;
  } catch {
    return null;
  }
}

/**
 * Extracts complete SSE events from a buffer.
 * Supports LF, CRLF, and CR event delimiters, including delimiters
 * split across network chunks.
 */
function extractSseEvents(buffer: string): {
  events: string[];
  remaining: string;
} {
  const events: string[] = [];
  const delimiter = /(?:\r\n|\r|\n){2}/g;

  let match: RegExpExecArray | null;

  while ((match = delimiter.exec(buffer)) !== null) {
    const block = buffer.slice(0, match.index);

    if (block.trim()) {
      events.push(block);
    }

    buffer = buffer.slice(match.index + match[0].length);
    delimiter.lastIndex = 0;
  }

  return {
    events,
    remaining: buffer,
  };
}

/**
 * Extracts the data field from an SSE event.
 */
function getSseEventData(block: string): string | null {
  const dataLines: string[] = [];

  for (const line of block.split(/\r\n|\r|\n/)) {
    if (line.startsWith(":")) {
      continue;
    }

    const separatorIndex = line.indexOf(":");
    const field =
      separatorIndex === -1 ? line : line.slice(0, separatorIndex);

    if (field !== "data") {
      continue;
    }

    let value =
      separatorIndex === -1 ? "" : line.slice(separatorIndex + 1);

    if (value.startsWith(" ")) {
      value = value.slice(1);
    }

    dataLines.push(value);
  }

  return dataLines.length > 0 ? dataLines.join("\n") : null;
}

function processSseEvent(
  block: string,
  model: string,
): StreamEvent[] {
  const data = getSseEventData(block);

  if (!data || data === "[DONE]") {
    return [];
  }

  const event = parseSseData(data);

  if (!event) {
    throw new TemporaryStreamError(
      `${model} returned an invalid streaming event.`,
    );
  }

  if (event.error) {
    const code = event.error.code;
    const message = event.error.message ?? "Unknown Gemini error.";

    if (code !== undefined && isRetryableStatus(code)) {
      throw new TemporaryStreamError(
        `${model} returned ${code}: ${message}`,
      );
    }

    console.error("Gemini streaming error", {
      model,
      code,
      message,
    });

    throw new GeminiError(
      "The AI service could not process that request.",
      502,
    );
  }

  if (
    event.promptFeedback?.blockReason ||
    event.candidates?.some(
      (candidate) => candidate.finishReason === "SAFETY",
    )
  ) {
    throw new GeminiError(
      "That request was blocked by the AI service. Try rephrasing it.",
      400,
    );
  }

  const results: StreamEvent[] = [];

  for (const candidate of event.candidates ?? []) {
    for (const part of candidate.content?.parts ?? []) {
      if (typeof part.text === "string" && part.text.length > 0) {
        results.push({
          text: part.text,
          model,
        });
      }
    }
  }

  return results;
}

async function* streamModel(
  model: string,
  apiKey: string,
  options: GeminiTextRequest,
  prompt: string,
): AsyncGenerator<StreamEvent> {
  const firstTokenTimeoutMs =
    options.firstTokenTimeoutMs ??
    DEFAULT_FIRST_TOKEN_TIMEOUT_MS;

  const inactivityTimeoutMs =
    options.streamInactivityTimeoutMs ??
    DEFAULT_STREAM_INACTIVITY_TIMEOUT_MS;

  const attempt = createAttemptSignal(options.signal, {
    initialTimeoutMs: firstTokenTimeoutMs,
    inactivityTimeoutMs,
  });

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

    // Give Gemini a full first-token window after response headers arrive.
    attempt.refreshTimeout(firstTokenTimeoutMs);
  } catch (error) {
    attempt.cleanup();

    if (options.signal?.aborted) {
      throw error;
    }

    if (attempt.timedOut()) {
      throw new TemporaryStreamError(`${model} timed out.`);
    }

    throw new TemporaryStreamError(
      `${model} could not be reached: ${
        error instanceof Error ? error.message : "Unknown network error"
      }`,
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

      console.error("Gemini rejected the streaming request", {
        status: response.status,
        model,
        detail,
      });

      throw new GeminiError(
        "The AI service could not process that request.",
        502,
      );
    }

    if (!response.body) {
      throw new TemporaryStreamError(
        `${model} returned no response stream.`,
      );
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();

    let buffer = "";
    let sawChunk = false;
    let streamCompleted = false;

    try {
      while (true) {
        const { done, value } = await reader.read();

        if (done) {
          streamCompleted = true;
          break;
        }

        // Once text has started, protect against an inactive stream.
        // Before the first text, keep the original first-token deadline.
        if (sawChunk) {
          attempt.refreshTimeout();
        }

        buffer += decoder.decode(value, { stream: true });

        const extracted = extractSseEvents(buffer);
        buffer = extracted.remaining;

        for (const block of extracted.events) {
          const events = processSseEvent(block, model);

          for (const event of events) {
            sawChunk = true;

            // After the first generated text, use the longer inactivity
            // timeout for the rest of the stream.
            attempt.refreshTimeout();

            yield event;
          }
        }
      }

      buffer += decoder.decode();

      // Process the final event even if Gemini did not terminate it
      // with a blank line.
      if (buffer.trim()) {
        const events = processSseEvent(buffer, model);

        for (const event of events) {
          sawChunk = true;
          attempt.refreshTimeout();
          yield event;
        }
      }
    } catch (error) {
      if (options.signal?.aborted) {
        throw error;
      }

      if (attempt.timedOut()) {
        throw new TemporaryStreamError(`${model} timed out.`);
      }

      throw error;
    } finally {
      if (!streamCompleted) {
        await reader.cancel().catch(() => undefined);
      }

      reader.releaseLock();
    }

    if (!sawChunk) {
      console.warn("Gemini stream completed without text", {
        model,
        contentType: response.headers.get("content-type"),
        responseStatus: response.status,
      });

      throw new TemporaryStreamError(
        `${model} returned a response without text.`,
      );
    }
  } finally {
    attempt.cleanup();
  }
}

/**
 * Streams Gemini text, falling back to the next configured model on
 * temporary failures. Invalid requests and credentials fail immediately.
 *
 * Fallback is only allowed before any generated text has been emitted.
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

  const effectiveOptions: GeminiTextRequest = {
    ...options,
    thinkingLevel:
      options.thinkingLevel === undefined
        ? config.thinkingLevel
        : options.thinkingLevel,
    firstTokenTimeoutMs:
      options.firstTokenTimeoutMs ?? config.firstTokenTimeoutMs,
    streamInactivityTimeoutMs:
      options.streamInactivityTimeoutMs ??
      config.streamInactivityTimeoutMs,
  };

  let lastError: Error | null = null;

  for (const model of config.models) {
    if (options.signal?.aborted) {
      options.signal.throwIfAborted();
    }

    let emittedText = false;
    let firstTokenMs: number | null = null;

    const attemptStartedAt = Date.now();

    try {
      for await (const event of streamModel(
        model,
        config.apiKey,
        effectiveOptions,
        prompt,
      )) {
        if (!emittedText) {
          firstTokenMs = Date.now() - attemptStartedAt;
        }

        emittedText = true;
        yield event;
      }

      console.info("Gemini streaming model completed", {
        model,
        firstTokenMs,
        durationMs: Date.now() - attemptStartedAt,
      });

      return;
    } catch (error) {
      const durationMs = Date.now() - attemptStartedAt;

      // Never switch models after the user has received part of a response.
      if (emittedText) {
        console.warn("Gemini streaming model failed after output", {
          model,
          firstTokenMs,
          durationMs,
        });

        throw error;
      }

      if (error instanceof GeminiError) {
        console.warn("Gemini streaming model failed", {
          model,
          durationMs,
          status: error.status,
        });

        throw error;
      }

      if (options.signal?.aborted) {
        options.signal.throwIfAborted();
      }

      if (isAbortError(error)) {
        throw error;
      }

      lastError =
        error instanceof Error ? error : new Error(String(error));

      console.warn("Gemini streaming model failed", {
        model,
        durationMs,
        error: lastError.message,
      });
    }
  }

  console.error("All Gemini streaming models failed", lastError?.message);

  throw new GeminiError(
    "The AI service is temporarily unavailable. Please try again.",
    503,
  );
}
