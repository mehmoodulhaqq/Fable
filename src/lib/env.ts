
/**
 * Server-only environment configuration.
 *
 * Every provider credential is read, trimmed and validated here so services
 * never touch `process.env` directly. Never import this module from client
 * components: none of these values are exposed to the browser.
 */

const DEFAULT_GEMINI_MODELS = [
  "gemini-3.8-flash",
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
] as const;

const GEMINI_MODEL_ENV_VARS = [
  "GEMINI_PRIMARY_MODEL",
  "GEMINI_BACKUP_MODEL_1",
  "GEMINI_BACKUP_MODEL_2",
] as const;

const DEFAULT_GEMINI_THINKING_LEVEL = "LOW" as const;
const DEFAULT_FIRST_TOKEN_TIMEOUT_MS = 12_000;
const DEFAULT_STREAM_INACTIVITY_TIMEOUT_MS = 30_000;

const DEFAULT_CLOUDFLARE_IMAGE_MODEL =
  "@cf/black-forest-labs/flux-1-schnell";

export type GeminiThinkingLevel = "LOW" | "MEDIUM" | "HIGH";

function assertServer(): void {
  if (typeof window !== "undefined") {
    throw new Error(
      "Environment configuration is only available on the server.",
    );
  }
}

function readEnv(name: string): string {
  return process.env[name]?.trim() ?? "";
}

function readFlag(name: string, fallback: boolean): boolean {
  const value = readEnv(name).toLowerCase();

  if (!value) {
    return fallback;
  }

  return !["0", "false", "no", "off"].includes(value);
}

function readPositiveInteger(name: string, fallback: number): number {
  const value = Number(readEnv(name));

  return Number.isSafeInteger(value) && value > 0 ? value : fallback;
}

function readThinkingLevel(): GeminiThinkingLevel {
  const value = readEnv("GEMINI_THINKING_LEVEL").toUpperCase();

  if (value === "MEDIUM" || value === "HIGH" || value === "LOW") {
    return value;
  }

  return DEFAULT_GEMINI_THINKING_LEVEL;
}

export interface GeminiConfig {
  apiKey: string;
  /** Primary model first, then each configured fallback. */
  models: string[];
  thinkingLevel: GeminiThinkingLevel | null;
  firstTokenTimeoutMs: number;
  streamInactivityTimeoutMs: number;
}

export function getGeminiConfig(): GeminiConfig | null {
  assertServer();

  const apiKey = readEnv("GEMINI_API_KEY");

  if (!apiKey) {
    return null;
  }

  const models = GEMINI_MODEL_ENV_VARS.map(
    (name, index) => readEnv(name) || DEFAULT_GEMINI_MODELS[index],
  );

  const uniqueModels = [...new Set(models)];

  return {
    apiKey,
    // Set AI_ENABLE_FALLBACK=false to try only the primary model.
    models: readFlag("AI_ENABLE_FALLBACK", true)
      ? uniqueModels
      : uniqueModels.slice(0, 1),
    thinkingLevel: readThinkingLevel(),
    firstTokenTimeoutMs: readPositiveInteger(
      "GEMINI_FIRST_TOKEN_TIMEOUT_MS",
      DEFAULT_FIRST_TOKEN_TIMEOUT_MS,
    ),
    streamInactivityTimeoutMs: readPositiveInteger(
      "GEMINI_STREAM_INACTIVITY_TIMEOUT_MS",
      DEFAULT_STREAM_INACTIVITY_TIMEOUT_MS,
    ),
  };
}

export function isGeminiConfigured(): boolean {
  return getGeminiConfig() !== null;
}

export interface CloudflareImageConfig {
  accountId: string;
  apiToken: string;
  model: string;
}

export function getCloudflareImageConfig(): CloudflareImageConfig | null {
  assertServer();

  const accountId = readEnv("CLOUDFLARE_ACCOUNT_ID");
  const apiToken = readEnv("CLOUDFLARE_API_TOKEN");

  if (!accountId || !apiToken) {
    return null;
  }

  return {
    accountId,
    apiToken,
    model:
      readEnv("CLOUDFLARE_IMAGE_MODEL") || DEFAULT_CLOUDFLARE_IMAGE_MODEL,
  };
}

export function isCloudflareImageConfigured(): boolean {
  return getCloudflareImageConfig() !== null;
}
