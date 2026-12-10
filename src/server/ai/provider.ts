import type {
  GeminiTextRequest,
  GeminiTextResult,
} from "@/server/services/gemini-service";
import { generateGeminiText } from "@/server/services/gemini-service";
import type { StreamEvent } from "./streaming";
import { streamGeminiText } from "./streaming";

export interface ProviderAdapter {
  generateText(options: GeminiTextRequest): Promise<GeminiTextResult>;
  streamText(options: GeminiTextRequest): AsyncGenerator<StreamEvent>;
}

/**
 * Adapter for the Gemini provider. Model selection, fallback order and the
 * shared credential configuration live in the service layer.
 */
export function createProvider(): ProviderAdapter {
  return {
    generateText: generateGeminiText,
    streamText: streamGeminiText,
  };
}

export const defaultProvider = createProvider();
