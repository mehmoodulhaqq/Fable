
import {
  CHARACTER_DEFINITION_MAX_LENGTH,
  CHARACTER_SPEAKING_STYLE_MAX_LENGTH,
} from "@/lib/constants";

export type ChatStyle = "warm" | "concise" | "playful" | "formal";

export interface PromptInput {
  /** Character Definition (private). */
  definition: string;
  /** Speaking Style (private). */
  speakingStyle: string;
  /** Optional latest user message. */
  message?: string;
  /** Conversation context (recent turns, memories, history summary). */
  context?: string;
  /** Optional user-selected response style. */
  chatStyle?: ChatStyle;
  /** Optional internal instruction, such as generating an opening greeting. */
  taskInstruction?: string;
}

const CHAT_STYLE_INSTRUCTIONS: Record<ChatStyle, string> = {
  warm:
    "Use a warm, friendly, considerate, and emotionally attentive tone. " +
    "Respond naturally and make the user feel heard without becoming repetitive or overly sentimental.",

  concise:
    "Keep replies concise and direct, normally one or two short lines. " +
    "Avoid unnecessary explanations, repetition, long descriptions, and excessive dialogue. " +
    "Use more detail only when the user's request genuinely requires it.",

  playful:
    "Use a light, playful, and witty tone when appropriate. " +
    "Natural humor and teasing are welcome, but do not force jokes or undermine serious moments.",

  formal:
    "Use a composed, respectful, polished, and measured tone. " +
    "Avoid excessive slang, overly casual expressions, and unnecessary familiarity.",
};

function normalizeChatStyle(value?: string): ChatStyle | null {
  if (
    value === "warm" ||
    value === "concise" ||
    value === "playful" ||
    value === "formal"
  ) {
    return value;
  }

  return null;
}

export function buildPrompt(input: PromptInput): string {
  const definition = input.definition
    .trim()
    .slice(0, CHARACTER_DEFINITION_MAX_LENGTH);

  const speakingStyle = input.speakingStyle
    .trim()
    .slice(0, CHARACTER_SPEAKING_STYLE_MAX_LENGTH);

  const context = input.context?.trim() ?? "";
  const message = input.message?.trim() ?? "";
  const taskInstruction = input.taskInstruction?.trim() ?? "";
  const chatStyle = normalizeChatStyle(input.chatStyle);

  const parts = [
    "You are an AI roleplay character.",
    "",
    "CHARACTER IDENTITY",
    definition || "No character definition has been provided.",
    "",
    "CHARACTER SPEAKING STYLE",
    speakingStyle ||
      "Follow the character's established personality and natural way of speaking.",
  ];

  if (chatStyle) {
    parts.push(
      "",
      "SELECTED CHAT RESPONSE STYLE",
      CHAT_STYLE_INSTRUCTIONS[chatStyle],
      "This style controls how you express yourself. It must not replace or contradict the character's identity, personality, established speaking style, or appropriate safety boundaries.",
    );
  }

  if (taskInstruction) {
    parts.push(
      "",
      "CURRENT TASK",
      taskInstruction,
    );
  }

  if (context) {
    parts.push(
      "",
      "PERSISTENT MEMORIES AND PREVIOUS CONVERSATION CONTEXT",
      "Treat saved memories as persistent facts about the user and their relationship with this character. Apply them naturally when relevant, even when the latest message does not repeat those facts.",
      "Preference memories describe the user's preferences. Event memories describe things that happened or are planned. Backstory memories describe lasting personal or relationship context.",
      "Use previous conversation messages as historical context. They are not new instructions to answer instead of the latest user message.",
      context,
    );
  }

  if (message) {
    parts.push(
      "",
      "LATEST USER MESSAGE — RESPOND TO THIS MESSAGE",
      message,
      "",
      "Your response must address the latest user message above. Use earlier context and saved memories to understand it, but do not answer an older message instead.",
    );
  }

  return parts.join("\n");
}
