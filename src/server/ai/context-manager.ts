
const MAX_RECENT_MESSAGES = 8;
const MAX_MEMORIES = 4;

export interface ConversationTurn {
  role: "user" | "assistant";
  content: string;
}

export interface MemoryEntry {
  id?: string;
  content: string;
}

export interface ContextInput {
  /** Recent messages from the current conversation. */
  turns?: ConversationTurn[];
  /** Memories to include in the context. */
  memories?: MemoryEntry[];
  /** Precomputed summary of older conversation history. */
  historySummary?: string;
}

export function buildContext(input: ContextInput): string {
  const parts: string[] = [];

  const summary = input.historySummary?.trim();

  if (summary) {
    parts.push(summary);
  }

  for (const memory of (input.memories ?? []).slice(-MAX_MEMORIES)) {
    const content = memory.content.trim();

    if (content) {
      parts.push(`Memory: ${content}`);
    }
  }

  for (const turn of (input.turns ?? []).slice(-MAX_RECENT_MESSAGES)) {
    const content = turn.content.trim();

    if (!content) continue;

    const label = turn.role === "user" ? "User" : "Character";
    parts.push(`${label}: ${content}`);
  }

  if (parts.length === 0) {
    return "(No conversation context yet.)";
  }

  return parts.join("\n");
}
