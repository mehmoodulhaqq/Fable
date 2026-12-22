
import { NextResponse, after } from "next/server";
import { cookies } from "next/headers";

import { isSupabaseConfigured } from "@/lib/supabase/server";
import {
  getCharacterForChat,
  getCharacterPromptDetails,
} from "@/server/services/character-service";
import {
  addAssistantMessage,
  addUserMessage,
  deleteConversation,
  ensureConversationForCharacter,
  getConversation,
  truncateConversationAfter,
  type Conversation,
  type ConversationMessage,
} from "@/server/services/conversation-service";
import { streamGeminiText } from "@/server/ai/streaming";
import {
  buildContext,
  type ConversationTurn,
} from "@/server/ai/context-manager";
import { buildPrompt } from "@/server/ai/prompt-builder";
import { extractMemoriesFromExchange } from "@/server/ai/memory-extraction-service";
import {
  addMemory,
  listMemoriesForCharacterForUser,
} from "@/server/services/memory-service";
import {
  AuthorizationError,
  getCurrentUser,
  requireUser,
} from "@/server/security/authorization";

const MAX_MESSAGE_LENGTH = 4000;
const GUEST_COOKIE = "fable_guest_session";
const MAX_HISTORY_TURNS = 40;
const MAX_CONTEXT_MEMORIES = 4;

interface IncomingMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

interface SavedMemory {
  id: string;
  kind: "preference" | "event" | "backstory";
  content: string;
}

function errorResponse(error: unknown) {
  if (error instanceof AuthorizationError) {
    return NextResponse.json(
      { error: error.message },
      { status: error.status },
    );
  }

  const status =
    error && typeof error === "object" && "status" in error
      ? (error as { status?: unknown }).status
      : null;

  if (typeof status === "number" && status >= 400 && status <= 599) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Could not process the chat.",
      },
      { status },
    );
  }

  console.error("Chat request failed", error);

  return NextResponse.json(
    { error: "Could not process the chat." },
    { status: 500 },
  );
}

function parseHistory(value: unknown): IncomingMessage[] {
  if (!Array.isArray(value)) return [];

  const now = new Date().toISOString();

  return value
    .filter(
      (item): item is Record<string, unknown> =>
        !!item && typeof item === "object",
    )
    .filter(
      (item) => item.role === "user" || item.role === "assistant",
    )
    .map((item) => ({
      id: typeof item.id === "string" ? item.id : crypto.randomUUID(),
      role: item.role as "user" | "assistant",
      content:
        typeof item.content === "string"
          ? item.content.slice(0, MAX_MESSAGE_LENGTH)
          : "",
      createdAt:
        typeof item.createdAt === "string" ? item.createdAt : now,
    }))
    .filter((item) => item.content.trim().length > 0)
    .slice(-MAX_HISTORY_TURNS);
}

function toConversation(messages: IncomingMessage[]): Conversation {
  const now = new Date().toISOString();

  return {
    id: crypto.randomUUID(),
    characterId: "",
    messages,
    startedAt: messages[0]?.createdAt ?? now,
    updatedAt: now,
  };
}

function toTurns(
  messages: { role: "user" | "assistant"; content: string }[],
): ConversationTurn[] {
  return messages.map((message) => ({
    role: message.role,
    content: message.content,
  }));
}

function normalizeMemoryContent(content: string): string {
  return content
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function getWords(value: string): Set<string> {
  const ignoredWords = new Set([
    "about",
    "after",
    "again",
    "also",
    "because",
    "been",
    "being",
    "could",
    "does",
    "doing",
    "from",
    "have",
    "here",
    "into",
    "just",
    "like",
    "more",
    "most",
    "only",
    "other",
    "really",
    "some",
    "such",
    "than",
    "that",
    "their",
    "them",
    "then",
    "there",
    "these",
    "they",
    "this",
    "those",
    "through",
    "very",
    "want",
    "what",
    "when",
    "where",
    "which",
    "while",
    "with",
    "would",
    "your",
  ]);

  return new Set(
    normalizeMemoryContent(value)
      .split(" ")
      .filter((word) => word.length > 2 && !ignoredWords.has(word)),
  );
}

function selectRelevantMemories(
  memories: SavedMemory[],
  message: string,
): SavedMemory[] {
  const messageWords = getWords(message);

  if (messageWords.size === 0) {
    return [];
  }

  return memories
    .map((memory) => {
      const memoryWords = getWords(memory.content);

      let score = 0;

      for (const word of memoryWords) {
        if (messageWords.has(word)) {
          score++;
        }
      }

      return { memory, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_CONTEXT_MEMORIES)
    .map((item) => item.memory);
}

function createTimingTracker() {
  const startedAt = performance.now();
  const stages: Record<string, number> = {};

  return {
    mark(name: string, stageStartedAt: number) {
      stages[name] = Math.round(performance.now() - stageStartedAt);
    },

    startStage() {
      return performance.now();
    },

    log(extra: Record<string, number> = {}) {
      console.info("Fable chat performance", {
        totalMs: Math.round(performance.now() - startedAt),
        ...stages,
        ...extra,
      });
    },
  };
}

function streamResponse(
  run: (
    send: (event: Record<string, unknown>) => void,
  ) => Promise<void>,
) {
  const encoder = new TextEncoder();
  let cancelled = false;

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: Record<string, unknown>) => {
        if (cancelled) return;

        controller.enqueue(
          encoder.encode(`${JSON.stringify(event)}\n`),
        );
      };

      try {
        await run(send);
      } catch (error) {
        console.error("Chat streaming failed", error);

        send({
          type: "error",
          error:
            error instanceof Error
              ? error.message
              : "The response could not be completed. Please try again.",
        });
      } finally {
        if (!cancelled) {
          controller.close();
        }
      }
    },

    cancel() {
      cancelled = true;
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}

export async function POST(request: Request) {
  const timing = createTimingTracker();

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Sign-in is not configured yet." },
      { status: 503 },
    );
  }

  try {
    const body: unknown = await request.json().catch(() => null);

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Invalid request." },
        { status: 400 },
      );
    }

    const {
      characterId,
      message,
      sessionId,
      conversationId,
      history,
      retryMessageId,
      greeting,
    } = body as Record<string, unknown>;

    const isGreeting = greeting === true;

    if (typeof characterId !== "string" || !characterId.trim()) {
      return NextResponse.json(
        { error: "A character is required." },
        { status: 400 },
      );
    }

    if (typeof message !== "string" || !message.trim()) {
      return NextResponse.json(
        { error: "A message is required." },
        { status: 400 },
      );
    }

    if (isGreeting && retryMessageId) {
      return NextResponse.json(
        { error: "A greeting cannot be retried as a user message." },
        { status: 400 },
      );
    }

    let trimmedMessage = message.trim();

    if (trimmedMessage.length > MAX_MESSAGE_LENGTH) {
      return NextResponse.json(
        {
          error: `Messages must be ${MAX_MESSAGE_LENGTH} characters or fewer.`,
        },
        { status: 400 },
      );
    }

    // Authenticated users must never be treated as guests
    // just because an old guest cookie exists.
    let stageStartedAt = timing.startStage();
    const user = await getCurrentUser().catch(() => null);
    timing.mark("authenticationMs", stageStartedAt);

    let isGuest = false;

    if (!user) {
      stageStartedAt = timing.startStage();
      const cookieStore = await cookies();
      const guestCookie = cookieStore.get(GUEST_COOKIE)?.value;
      timing.mark("guestSessionCheckMs", stageStartedAt);

      if (!guestCookie) {
        return NextResponse.json(
          { error: "You need to sign in or start a guest session." },
          { status: 401 },
        );
      }

      if (
        typeof sessionId !== "string" ||
        sessionId !== guestCookie
      ) {
        return NextResponse.json(
          { error: "Invalid guest session." },
          { status: 403 },
        );
      }

      isGuest = true;
    }

    // Load only the fields needed for chat.
    stageStartedAt = timing.startStage();
    const character = await getCharacterForChat(characterId);
    timing.mark("characterLoadMs", stageStartedAt);

    if (!character) {
      return NextResponse.json(
        { error: "Character not found." },
        { status: 404 },
      );
    }

    // Guests can only chat with public characters.
    if (isGuest && character.visibility !== "public") {
      return NextResponse.json(
        {
          error: "This character is private and not accessible to guests.",
        },
        { status: 403 },
      );
    }

    // Signed-in users may chat with public characters.
    // Private characters are restricted to their creator.
    if (
      !isGuest &&
      character.visibility === "private" &&
      character.creatorId !== user?.id
    ) {
      return NextResponse.json(
        { error: "This character is private." },
        { status: 403 },
      );
    }

    // Start independent preparation work.
    const memoriesPromise: Promise<SavedMemory[]> =
      !isGuest && user
        ? (async () => {
            const startedAt = timing.startStage();

            try {
              const memories =
                await listMemoriesForCharacterForUser(
                  characterId,
                  user.id,
                );

              return memories.map((memory) => ({
                id: memory.id,
                kind: memory.kind,
                content: memory.content,
              }));
            } catch (error) {
              console.error(
                "Could not retrieve character memories",
                error,
              );

              return [];
            } finally {
              timing.mark("memoryRetrievalMs", startedAt);
            }
          })()
        : Promise.resolve([]);

    const promptDetailsPromise = (async () => {
      const startedAt = timing.startStage();

      try {
        return await getCharacterPromptDetails(
          characterId,
          user?.id ?? null,
          character,
        );
      } finally {
        timing.mark("promptDetailsMs", startedAt);
      }
    })();

    let previousTurns: ConversationTurn[] = [];
    let registeredConversation: Conversation | null = null;
    let retryMessageIds: string[] = [];
    let conversationToReplace: Conversation | null = null;
    let guestPreviousMessages: IncomingMessage[] = [];

    stageStartedAt = timing.startStage();

    if (isGuest) {
      guestPreviousMessages = parseHistory(history);
      previousTurns = toTurns(guestPreviousMessages);
    } else {
      const userId = user!.id;

      const requestedConversationId =
        typeof conversationId === "string" &&
        conversationId.trim()
          ? conversationId.trim()
          : "";

      registeredConversation = requestedConversationId
        ? await getConversation(userId, requestedConversationId)
        : null;

      if (
        typeof retryMessageId === "string" &&
        retryMessageId.trim()
      ) {
        const targetMessageId = retryMessageId.trim();

        if (
          !registeredConversation ||
          registeredConversation.characterId !== characterId
        ) {
          return NextResponse.json(
            { error: "Conversation not found." },
            { status: 404 },
          );
        }

        const targetIndex =
          registeredConversation.messages.findIndex(
            (item) =>
              item.id === targetMessageId &&
              item.role === "assistant",
          );

        if (targetIndex < 0) {
          return NextResponse.json(
            { error: "Reply not found." },
            { status: 404 },
          );
        }

        let retryUserIndex = targetIndex - 1;

        while (
          retryUserIndex >= 0 &&
          registeredConversation.messages[retryUserIndex].role !==
            "user"
        ) {
          retryUserIndex--;
        }

        if (retryUserIndex < 0) {
          return NextResponse.json(
            { error: "Could not find the message to retry." },
            { status: 400 },
          );
        }

        trimmedMessage = registeredConversation.messages[
          retryUserIndex
        ].content
          .trim()
          .slice(0, MAX_MESSAGE_LENGTH);

        previousTurns = toTurns(
          registeredConversation.messages.slice(0, retryUserIndex),
        );

        retryMessageIds = registeredConversation.messages
          .slice(retryUserIndex)
          .map((item) => item.id);

        conversationToReplace = registeredConversation;
      } else {
        previousTurns = registeredConversation?.messages
          ? toTurns(registeredConversation.messages)
          : [];
      }
    }

    timing.mark("conversationLoadMs", stageStartedAt);

    const [savedMemories, promptDetails] = await Promise.all([
      memoriesPromise,
      promptDetailsPromise,
    ]);

    const relevantMemories = selectRelevantMemories(
      savedMemories,
      trimmedMessage,
    );

    const definition =
      promptDetails?.definition ||
      [
        `Name: ${character.name}`,
        character.tagline ? `Tagline: ${character.tagline}` : "",
        character.description
          ? `Background: ${character.description}`
          : "",
      ]
        .filter(Boolean)
        .join("\n");

    const speakingStyle = promptDetails?.speakingStyle ?? "";

    stageStartedAt = timing.startStage();

    const context = buildContext({
      turns: previousTurns,
      memories: relevantMemories,
    });

    const prompt = buildPrompt({
      definition,
      speakingStyle,
      message: trimmedMessage,
      context,
    });

    timing.mark("promptBuildMs", stageStartedAt);

    // Starter prompts are instructions for the character's first
    // response, not messages written by the user.
    const userMessage: IncomingMessage | null = isGreeting
      ? null
      : {
          id: crypto.randomUUID(),
          role: "user",
          content: trimmedMessage,
          createdAt: new Date().toISOString(),
        };

    const assistantMessageId = crypto.randomUUID();

    return streamResponse(async (send) => {
      let reply = "";
      let firstChunkAt: number | null = null;
      const providerStartedAt = performance.now();

      for await (const chunk of streamGeminiText({
        prompt,
        signal: request.signal,
      })) {
        if (request.signal.aborted) {
          throw new Error("The request was cancelled.");
        }

        if (firstChunkAt === null) {
          firstChunkAt = performance.now();
        }

        reply += chunk.text;

        send({
          type: "chunk",
          text: chunk.text,
        });
      }

      const providerFinishedAt = performance.now();

      reply = reply.trim();

      if (!reply) {
        throw new Error("The AI service returned an empty response.");
      }

      const assistantMessage: IncomingMessage = {
        id: assistantMessageId,
        role: "assistant",
        content: reply,
        createdAt: new Date().toISOString(),
      };

      if (isGuest) {
        const messages = [
          ...guestPreviousMessages,
          ...(userMessage ? [userMessage] : []),
          assistantMessage,
        ];

        const conversation = toConversation(messages);

        conversation.id =
          typeof conversationId === "string" &&
          conversationId.length <= 100
            ? conversationId
            : conversation.id;

        conversation.characterId = characterId;

        timing.log({
          timeToFirstChunkMs:
            firstChunkAt === null
              ? -1
              : Math.round(firstChunkAt - providerStartedAt),
          providerTotalMs: Math.round(
            providerFinishedAt - providerStartedAt,
          ),
          persistenceMs: 0,
        });

        send({
          type: "done",
          conversation,
        });

        return;
      }

      const userId = user!.id;
      const persistenceStartedAt = performance.now();

      const conversation =
        conversationToReplace ??
        (registeredConversation &&
        registeredConversation.characterId === characterId
          ? registeredConversation
          : await ensureConversationForCharacter(
              userId,
              characterId,
            ));

      if (retryMessageIds.length > 0) {
        await truncateConversationAfter(
          userId,
          conversation.id,
          retryMessageIds,
        );
      }

      const savedMessages: ConversationMessage[] = [];

      if (userMessage) {
        const savedUserMessage = await addUserMessage(
          userId,
          conversation.id,
          trimmedMessage,
        );

        savedMessages.push(savedUserMessage);
      }

      const savedAssistantMessage = await addAssistantMessage(
        conversation.id,
        reply,
      );

      savedMessages.push(savedAssistantMessage);

      // Reconstruct the final conversation from existing history
      // and the newly inserted database rows.
      // This avoids reloading the entire conversation after every reply.
      const existingMessages =
        retryMessageIds.length > 0
          ? conversation.messages.filter(
              (item) => !retryMessageIds.includes(item.id),
            )
          : conversation.messages;

      const finalConversation: Conversation = {
        ...conversation,
        updatedAt: savedAssistantMessage.createdAt,
        messages: [...existingMessages, ...savedMessages],
      };

      const persistenceFinishedAt = performance.now();

      timing.log({
        timeToFirstChunkMs:
          firstChunkAt === null
            ? -1
            : Math.round(firstChunkAt - providerStartedAt),
        providerTotalMs: Math.round(
          providerFinishedAt - providerStartedAt,
        ),
        persistenceMs: Math.round(
          persistenceFinishedAt - persistenceStartedAt,
        ),
      });

      send({
        type: "done",
        conversation: finalConversation,
      });

      // Run memory extraction after the response finishes.
      // This no longer delays completion of the chat stream.
      if (userMessage) {
        after(async () => {
          try {
            const candidates = await extractMemoriesFromExchange({
              userMessage: trimmedMessage,
              assistantMessage: reply,
              existingMemories: savedMemories.map((memory) => ({
                kind: memory.kind,
                content: memory.content,
              })),
            });

            const existingContent = new Set(
              savedMemories.map((memory) =>
                normalizeMemoryContent(memory.content),
              ),
            );

            for (const candidate of candidates) {
              const normalizedContent = normalizeMemoryContent(
                candidate.content,
              );

              if (
                !normalizedContent ||
                existingContent.has(normalizedContent)
              ) {
                continue;
              }

              try {
                await addMemory(
                  characterId,
                  candidate.kind,
                  candidate.content,
                );

                existingContent.add(normalizedContent);
              } catch (error) {
                console.error(
                  "Could not save extracted memory",
                  error,
                );
              }
            }
          } catch (error) {
            console.error("Memory extraction failed", error);
          }
        });
      }
    });
  } catch (error) {
    timing.log();
    return errorResponse(error);
  }
}

export async function DELETE(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Chat is not configured yet." },
      { status: 503 },
    );
  }

  try {
    const user = await requireUser();

    const conversationId = new URL(
      request.url,
    ).searchParams.get("conversationId")?.trim();

    if (!conversationId) {
      return NextResponse.json(
        { error: "A conversation is required." },
        { status: 400 },
      );
    }

    await deleteConversation(user.id, conversationId);

    return NextResponse.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
