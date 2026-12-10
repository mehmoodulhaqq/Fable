import {
  CHARACTER_DEFINITION_MAX_LENGTH,
  CHARACTER_SPEAKING_STYLE_MAX_LENGTH,
} from "@/lib/constants";

export interface PromptInput {
  /** Character Definition (private). */
  definition: string;
  /** Speaking Style (private). */
  speakingStyle: string;
  /** Optional latest user message. */
  message?: string;
  /** Conversation context (recent turns, memories, history summary). */
  context?: string;
}

export function buildPrompt(input: PromptInput): string {
  const definition = input.definition
    .trim()
    .slice(0, CHARACTER_DEFINITION_MAX_LENGTH);
  const speakingStyle = input.speakingStyle
    .trim()
    .slice(0, CHARACTER_SPEAKING_STYLE_MAX_LENGTH);
  const message = input.message?.trim() ?? "";

  const parts = [
    "You are an AI roleplay character.",
    `Definition: ${definition || "not set"}`,
    `Speaking style: ${speakingStyle || "not set"}`,
  ];

  if (message) {
    parts.push(`User message: ${message}`);
  }

  if (input.context?.trim()) {
    parts.push(`Conversation context:\n${input.context.trim()}`);
  }

  return parts.join("\n");
}
