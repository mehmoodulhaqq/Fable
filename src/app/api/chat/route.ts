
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
  type MemoryKind,
} from "@/server/ai/context-manager";
import {
  buildPrompt,
  type ChatStyle,
} from "@/server/ai/prompt-builder";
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
const MAX_GREETING_LENGTH = 1000;
const MAX_GREETINGS = 12;
const GUEST_COOKIE = "fable_guest_session";
const MAX_HISTORY_TURNS = 40;
const MAX_CONTEXT_MEMORIES = 4;

const CHAT_IMAGE_MARKER = "fable-image:";

interface IncomingMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  type?: string;
}

interface SavedMemory {
  id: string;
  kind: MemoryKind;
  content: string;
}

interface RetryState {
  message: string;
  previousMessages: IncomingMessage[];
  removedMessageIds: string[];
  isOpeningGreeting: boolean;
  previousGreeting?: string;
}

function isChatImageMessage(message: {
  role: "user" | "assistant";
  content: string;
  type?: string;
}): boolean {
  if (message.role !== "assistant") {
    return false;
  }

  if (message.type === "image") {
    return true;
  }

  if (message.content.startsWith(CHAT_IMAGE_MARKER)) {
    return true;
  }

  try {
    const parsed: unknown = JSON.parse(message.content);

    return (
      !!parsed &&
      typeof parsed === "object" &&
      "type" in parsed &&
      parsed.type === "fable-image"
    );
  } catch {
    return false;
  }
}

/**
 * Converts a stored image marker into a lightweight assistant event.
 * The model doesn't receive image-marker JSON or need to inspect the image.
 */
function createChatImageContext(content: string): string {
  if (!content.startsWith(CHAT_IMAGE_MARKER)) {
    return "I generated and shared an image in this conversation.";
  }

  try {
    const parsed: unknown = JSON.parse(
      content.slice(CHAT_IMAGE_MARKER.length),
    );

    if (!parsed || typeof parsed !== "object") {
      return "I generated and shared an image in this conversation.";
    }

    const data = parsed as {
      prompt?: unknown;
      userRequest?: unknown;
    };

    const userRequest =
      typeof data.userRequest === "string"
        ? data.userRequest.trim().slice(0, MAX_MESSAGE_LENGTH)
        : "";

    const prompt =
      typeof data.prompt === "string"
        ? data.prompt.trim().slice(0, 1800)
        : "";

    return [
      "I generated and shared an image in response to the user's request.",
      userRequest
        ? `Original request: ${userRequest}`
        : "",
      prompt
        ? `Image direction used: ${prompt}`
        : "",
      "The image was successfully saved and shared in this conversation.",
    ]
      .filter(Boolean)
      .join("\n");
  } catch {
    return "I generated and shared an image in this conversation.";
  }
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
  if (!Array.isArray(value)) {
    return [];
  }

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
      type: typeof item.type === "string" ? item.type : undefined,
    }))
    .filter((item) => item.content.trim().length > 0)
    .slice(-MAX_HISTORY_TURNS);
}

function toConversation(messages: IncomingMessage[]): Conversation {
  const now = new Date().toISOString();

  return {
    id: crypto.randomUUID(),
    characterId: "",
    messages: messages.map((message) => ({
      ...message,
      type: message.type,
    })) as ConversationMessage[],
    startedAt: messages[0]?.createdAt ?? now,
    updatedAt: now,
  };
}

function toTurns(
  messages: {
    role: "user" | "assistant";
    content: string;
    type?: string;
  }[],
): ConversationTurn[] {
  return messages.flatMap((message) => {
    if (!isChatImageMessage(message)) {
      return [
        {
          role: message.role,
          content: message.content,
        },
      ];
    }

    return [
      {
        role: "assistant" as const,
        content: createChatImageContext(message.content),
      },
    ];
  });
}

function normalizeMemoryContent(content: string): string {
  return content
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeChatStyle(value: unknown): ChatStyle | undefined {
  if (
    value === "warm" ||
    value === "concise" ||
    value === "playful" ||
    value === "formal"
  ) {
    return value;
  }

  return undefined;
}

function parseGreetings(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const seen = new Set<string>();
  const greetings: string[] = [];

  for (const item of value) {
    if (typeof item !== "string") {
      continue;
    }

    const greeting = item.trim().slice(0, MAX_GREETING_LENGTH);

    if (!greeting || seen.has(greeting)) {
      continue;
    }

    seen.add(greeting);
    greetings.push(greeting);

    if (greetings.length >= MAX_GREETINGS) {
      break;
    }
  }

  return greetings;
}

function createGreetingInstruction(
  greetings: string[],
  previousGreeting?: string,
): string {
  const configuredGreetings =
    greetings.length > 0
      ? greetings
          .map((greeting, index) => `${index + 1}. ${greeting}`)
          .join("\n")
      : "No configured greetings are available. Create a short, natural opening greeting that fits the character.";

  return [
    "This is the opening greeting of a new conversation.",
    "You must speak as the character, not as an assistant explaining a task.",
    "Choose one greeting from the configured options below and deliver it naturally.",
    "Do not show the list, explain your choice, mention that you are selecting a greeting, or provide multiple alternatives.",
    "Return only the greeting itself.",
    "",
    "CONFIGURED GREETINGS:",
    configuredGreetings,
    previousGreeting
      ? [
          "",
          "The previous opening greeting was:",
          previousGreeting,
          "Choose a different configured greeting if another option is available. Do not repeat the previous greeting.",
        ].join("\n")
      : "",
  ]
    .filter(Boolean)
    .join("\n");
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
        if (cancelled) {
          return;
        }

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

function prepareRetry(
  messages: IncomingMessage[],
  retryMessageId: string,
  greetingRequested: boolean,
): RetryState | null {
  const targetIndex = messages.findIndex(
    (item) =>
      item.id === retryMessageId &&
      item.role === "assistant" &&
      !isChatImageMessage(item),
  );

  if (targetIndex < 0) {
    return null;
  }

  let userIndex = targetIndex - 1;

  while (
    userIndex >= 0 &&
    messages[userIndex].role !== "user"
  ) {
    userIndex--;
  }

  if (userIndex < 0) {
    if (!greetingRequested || targetIndex !== 0) {
      return null;
    }

    return {
      message: "",
      previousMessages: messages.slice(0, targetIndex),
      removedMessageIds: messages.slice(targetIndex).map((item) => item.id),
      isOpeningGreeting: true,
      previousGreeting: messages[targetIndex].content,
    };
  }

  return {
    message: messages[userIndex].content
      .trim()
      .slice(0, MAX_MESSAGE_LENGTH),
    previousMessages: messages.slice(0, userIndex),
    removedMessageIds: messages.slice(userIndex).map((item) => item.id),
    isOpeningGreeting: false,
  };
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

    const requestBody = body as Record<string, unknown>;

    const {
      characterId,
      message,
      sessionId,
      conversationId,
      history,
      retryMessageId,
    } = requestBody;

    const greetingRequested = requestBody.greeting === true;
    const chatStyle = normalizeChatStyle(requestBody.chatStyle);
    const configuredGreetings = parseGreetings(requestBody.greetings);

    if (typeof characterId !== "string" || !characterId.trim()) {
      return NextResponse.json(
        { error: "A character is required." },
        { status: 400 },
      );
    }

    const isRetry =
      typeof retryMessageId === "string" &&
      retryMessageId.trim().length > 0;

    if (
      !greetingRequested &&
      (typeof message !== "string" || !message.trim())
    ) {
      return NextResponse.json(
        { error: "A message is required." },
        { status: 400 },
      );
    }

    let trimmedMessage =
      typeof message === "string" ? message.trim() : "";

    if (trimmedMessage.length > MAX_MESSAGE_LENGTH) {
      return NextResponse.json(
        {
          error: `Messages must be ${MAX_MESSAGE_LENGTH} characters or fewer.`,
        },
        { status: 400 },
      );
    }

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

    stageStartedAt = timing.startStage();

    const character = await getCharacterForChat(characterId);

    timing.mark("characterLoadMs", stageStartedAt);

    if (!character) {
      return NextResponse.json(
        { error: "Character not found." },
        { status: 404 },
      );
    }

    if (isGuest && character.visibility !== "public") {
      return NextResponse.json(
        {
          error: "This character is private and not accessible to guests.",
        },
        { status: 403 },
      );
    }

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

              return memories
                .map((memory) => ({
                  id: memory.id,
                  kind: memory.kind,
                  content: memory.content,
                }))
                .filter((memory) => memory.content.trim().length > 0);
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

    let previousMessages: IncomingMessage[] = [];
    let previousTurns: ConversationTurn[] = [];
    let registeredConversation: Conversation | null = null;
    let conversationToReplace: Conversation | null = null;
    let retryState: RetryState | null = null;

    let guestConversationId =
      typeof conversationId === "string" &&
      conversationId.trim().length <= 100
        ? conversationId.trim()
        : "";

    stageStartedAt = timing.startStage();

    if (isGuest) {
      previousMessages = parseHistory(history);

      if (isRetry) {
        retryState = prepareRetry(
          previousMessages,
          (retryMessageId as string).trim(),
          greetingRequested,
        );

        if (!retryState) {
          return NextResponse.json(
            { error: "The reply to retry could not be found." },
            { status: 404 },
          );
        }

        trimmedMessage = retryState.message;
        previousMessages = retryState.previousMessages;
      }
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
        requestedConversationId &&
        (!registeredConversation ||
          registeredConversation.characterId !== characterId)
      ) {
        return NextResponse.json(
          { error: "Conversation not found." },
          { status: 404 },
        );
      }

      if (isRetry) {
        if (!registeredConversation) {
          return NextResponse.json(
            { error: "Conversation not found." },
            { status: 404 },
          );
        }

        retryState = prepareRetry(
          registeredConversation.messages.map((item) => ({
            id: item.id,
            role: item.role,
            content: item.content,
            createdAt: item.createdAt,
            type: item.type,
          })),
          (retryMessageId as string).trim(),
          greetingRequested,
        );

        if (!retryState) {
          return NextResponse.json(
            { error: "The reply to retry could not be found." },
            { status: 404 },
          );
        }

        trimmedMessage = retryState.message;
        previousMessages = retryState.previousMessages;
        conversationToReplace = registeredConversation;
      } else {
        previousMessages =
          registeredConversation?.messages.map((item) => ({
            id: item.id,
            role: item.role,
            content: item.content,
            createdAt: item.createdAt,
            type: item.type,
          })) ?? [];
      }

      if (
        greetingRequested &&
        !isRetry &&
        !registeredConversation
      ) {
        registeredConversation = await ensureConversationForCharacter(
          userId,
          characterId,
        );

        if (registeredConversation.characterId !== characterId) {
          return NextResponse.json(
            { error: "Conversation not found." },
            { status: 404 },
          );
        }
      }
    }

    previousTurns = toTurns(previousMessages);

    timing.mark("conversationLoadMs", stageStartedAt);

    if (greetingRequested && !isRetry && previousMessages.length > 0) {
      const existingConversation = isGuest
        ? (() => {
            const conversation = toConversation(previousMessages);
            conversation.id = guestConversationId || conversation.id;
            conversation.characterId = characterId;
            return conversation;
          })()
        : registeredConversation;

      if (existingConversation) {
        return streamResponse(async (send) => {
          send({
            type: "done",
            conversation: existingConversation,
          });
        });
      }
    }

    const [savedMemories, promptDetails] = await Promise.all([
      memoriesPromise,
      promptDetailsPromise,
    ]);

    const contextMemories = savedMemories.slice(-MAX_CONTEXT_MEMORIES);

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

    const context = buildContext({
      turns: previousTurns,
      memories: contextMemories,
    });

    const taskInstruction = greetingRequested
      ? createGreetingInstruction(
          configuredGreetings,
          retryState?.previousGreeting,
        )
      : undefined;

    stageStartedAt = timing.startStage();

    const prompt = buildPrompt({
      definition,
      speakingStyle,
      context,
      message: greetingRequested ? undefined : trimmedMessage,
      chatStyle,
      taskInstruction,
    });

    timing.mark("promptBuildMs", stageStartedAt);

    const userMessage: IncomingMessage | null = greetingRequested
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
          ...previousMessages,
          ...(userMessage ? [userMessage] : []),
          assistantMessage,
        ];

        const conversation = toConversation(messages);
        conversation.id = guestConversationId || conversation.id;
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
        registeredConversation ??
        (await ensureConversationForCharacter(
          userId,
          characterId,
        ));

      if (conversation.characterId !== characterId) {
        throw new Error("Conversation not found.");
      }

      if (retryState?.removedMessageIds.length) {
        await truncateConversationAfter(
          userId,
          conversation.id,
          retryState.removedMessageIds,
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

      const removedIds = new Set(
        retryState?.removedMessageIds ?? [],
      );

      const existingMessages = conversation.messages.filter(
        (item) => !removedIds.has(item.id),
      );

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

      if (!userMessage) {
        return;
      }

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
