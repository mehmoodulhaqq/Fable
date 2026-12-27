
const MAX_RECENT_MESSAGES = 8;
const MAX_MEMORIES = 4;
const MAX_MEMORY_CONTENT_LENGTH = 1000;
const MAX_HISTORY_SUMMARY_LENGTH = 3000;

export interface ConversationTurn {
  role: "user" | "assistant";
  content: string;
}

export type MemoryKind = "preference" | "event" | "backstory";

export interface MemoryEntry {
  id?: string;
  kind?: MemoryKind;
  content: string;
}

export interface ContextInput {
  /** Recent messages from the current conversation. */
  turns?: ConversationTurn[];
  /** Saved memories that should persist across conversations. */
  memories?: MemoryEntry[];
  /** Precomputed summary of older conversation history. */
  historySummary?: string;
}

const MEMORY_LABELS: Record<MemoryKind, string> = {
  preference: "Preference",
  event: "Event",
  backstory: "Backstory",
};

function formatMemory(memory: MemoryEntry): string {
  const content = memory.content
    .trim()
    .slice(0, MAX_MEMORY_CONTENT_LENGTH);

  if (!content) {
    return "";
  }

  const label =
    memory.kind && memory.kind in MEMORY_LABELS
      ? MEMORY_LABELS[memory.kind]
      : "Saved memory";

  return `${label}: ${content}`;
}

export function buildContext(input: ContextInput): string {
  const parts: string[] = [];

  const summary = input.historySummary
    ?.trim()
    .slice(0, MAX_HISTORY_SUMMARY_LENGTH);

  if (summary) {
    parts.push(`Earlier conversation summary:\n${summary}`);
  }

  const memories = (input.memories ?? [])
    .slice(-MAX_MEMORIES)
    .map(formatMemory)
    .filter(Boolean);

  if (memories.length > 0) {
    parts.push(
      "Persistent saved memories:",
      ...memories,
    );
  }

  const turns = (input.turns ?? [])
    .filter((turn) => turn.content.trim().length > 0)
    .slice(-MAX_RECENT_MESSAGES);

  if (turns.length > 0) {
    parts.push("Recent conversation history:");

    for (const turn of turns) {
      const content = turn.content.trim();
      const label = turn.role === "user" ? "User" : "Character";

      parts.push(`${label}: ${content}`);
    }
  }

  if (parts.length === 0) {
    return "(No conversation context yet.)";
  }

  return parts.join("\n");
}
