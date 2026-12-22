
import {
  generateGeminiText,
} from "@/server/services/gemini-service";

import type {
  MemoryKind,
} from "@/server/services/memory-service";

const MAX_EXTRACTED_MEMORIES = 4;
const MAX_MEMORY_CONTENT_LENGTH = 300;
const MAX_EXISTING_MEMORIES = 30;

export interface MemoryCandidate {
  kind: MemoryKind;
  content: string;
}

export interface MemoryExtractionInput {
  userMessage: string;
  assistantMessage: string;
  existingMemories?: {
    kind: MemoryKind;
    content: string;
  }[];
  signal?: AbortSignal;
}

const VALID_KINDS: MemoryKind[] = [
  "preference",
  "event",
  "backstory",
];

function extractJson(text: string): unknown {
  const cleaned = text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");

  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");

    if (start === -1 || end <= start) {
      throw new Error("Gemini returned invalid memory data.");
    }

    return JSON.parse(cleaned.slice(start, end + 1));
  }
}

function validateCandidates(value: unknown): MemoryCandidate[] {
  if (!value || typeof value !== "object") {
    return [];
  }

  const memories = (value as { memories?: unknown }).memories;

  if (!Array.isArray(memories)) {
    return [];
  }

  const candidates: MemoryCandidate[] = [];
  const seen = new Set<string>();

  for (const item of memories) {
    if (!item || typeof item !== "object") continue;

    const candidate = item as {
      kind?: unknown;
      content?: unknown;
    };

    if (
      typeof candidate.kind !== "string" ||
      !VALID_KINDS.includes(candidate.kind as MemoryKind) ||
      typeof candidate.content !== "string"
    ) {
      continue;
    }

    const content = candidate.content
      .trim()
      .replace(/\s+/g, " ")
      .slice(0, MAX_MEMORY_CONTENT_LENGTH);

    if (!content) continue;

    const normalized = content.toLowerCase();

    if (seen.has(normalized)) continue;

    seen.add(normalized);

    candidates.push({
      kind: candidate.kind as MemoryKind,
      content,
    });

    if (candidates.length >= MAX_EXTRACTED_MEMORIES) {
      break;
    }
  }

  return candidates;
}

/**
 * Extracts durable, useful memories from a single conversation exchange.
 *
 * This function does not write to the database. The caller is responsible
 * for saving returned candidates under the authenticated user's account.
 */
export async function extractMemoriesFromExchange(
  input: MemoryExtractionInput,
): Promise<MemoryCandidate[]> {
  const userMessage = input.userMessage.trim();
  const assistantMessage = input.assistantMessage.trim();

  if (!userMessage || !assistantMessage) {
    return [];
  }

  if (input.signal?.aborted) {
    input.signal.throwIfAborted();
  }

  const existingMemories = (input.existingMemories ?? [])
    .slice(0, MAX_EXISTING_MEMORIES)
    .map((memory) => ({
      kind: memory.kind,
      content: memory.content.slice(0, MAX_MEMORY_CONTENT_LENGTH),
    }));

  const prompt = `
You are the memory extraction component of Fable, an AI character platform.

Your task is to identify information about the USER that would be useful
to remember across future conversations with this character.

Only extract information that is:
- Explicitly stated or clearly established by the user.
- Likely to remain useful in future conversations.
- Relevant to the relationship or ongoing context with this character.
- Not already represented in the existing memories.

Memory categories:

1. preference
   Stable preferences, likes, dislikes, communication preferences,
   hobbies, and recurring interests.

2. event
   Important events, meaningful experiences, and ongoing life events
   explicitly shared by the user.

3. backstory
   Relevant personal background, recurring circumstances, relationships,
   and long-term goals explicitly shared by the user.

Do not:
- Invent details or make assumptions about the user.
- Treat fictional roleplay statements as real-life user facts.
- Save temporary questions, one-time requests, or ordinary conversation.
- Save passwords, API keys, credentials, or private account identifiers.
- Save highly sensitive personal information.
- Save details that are already covered by existing memories.
- Extract facts about the AI character and incorrectly attribute them to the user.

If there is nothing worth remembering, return an empty array.

Return ONLY valid JSON using this exact structure:

{
  "memories": [
    {
      "kind": "preference",
      "content": "The user prefers thoughtful and detailed conversations."
    }
  ]
}

Return no more than ${MAX_EXTRACTED_MEMORIES} memories.
Keep each memory concise, self-contained, and under ${MAX_MEMORY_CONTENT_LENGTH} characters.

EXISTING MEMORIES:
${JSON.stringify(existingMemories)}

USER MESSAGE:
${userMessage}

CHARACTER RESPONSE:
${assistantMessage}
`.trim();

  try {
    const result = await generateGeminiText({
      prompt,
      temperature: 0.1,
      maxOutputTokens: 700,
      signal: input.signal,
    });

    const parsed = extractJson(result.text);

    return validateCandidates(parsed);
  } catch (error) {
    if (input.signal?.aborted) {
      input.signal.throwIfAborted();
    }

    console.error("Memory extraction failed", error);

    return [];
  }
}
