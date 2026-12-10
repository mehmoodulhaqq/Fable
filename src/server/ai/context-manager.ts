const MAX_RECENT_TURNS = 8;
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
  /** Recent turns of the current conversation. */
  turns?: ConversationTurn[];
  /** Memories to include in the context. */
  memories?: MemoryEntry[];
  /** Precomputed summary of older conversation history. */
  historySummary?: string;
}

export function buildContext(input: ContextInput): string {
  const parts: string[] = [];

  if (input.historySummary?.trim()) {
    parts.push(input.historySummary.trim());
  }

  for (const memory of (input.memories ?? []).slice(-MAX_MEMORIES)) {
    parts.push(`Memory: ${memory.content.trim()}`);
  }

  for (const turn of (input.turns ?? []).slice(-MAX_RECENT_TURNS)) {
    const label = turn.role === "user" ? "User" : "Character";
    parts.push(`${label}: ${turn.content.trim()}`);
  }

  if (parts.length === 0) {
    return "(No conversation context yet.)";
  }

  return parts.join("\n");
}
