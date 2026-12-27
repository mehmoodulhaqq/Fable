
"use client";

import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";

import { Avatar } from "@/components/avatar";
import { ConfirmDialog } from "@/components/dialogs";
import { Button, TextArea } from "@/components/form-controls";
import { cn } from "@/lib/utils";
import {
  createGuestConversation,
  deleteGuestConversation,
  ensureGuestCookie,
  getOrCreateSessionId,
  saveGuestConversation,
  type GuestConversation,
} from "@/lib/guest-chat";
import type { Conversation } from "@/server/services/conversation-service";

interface DisplayMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  kind?: "image";
  prompt?: string;
  imageUrl?: string;
  imagePath?: string;
}

type Rating = "like" | "dislike";
type ChatStyle = "warm" | "concise" | "playful" | "formal";

type IconName =
  | "send"
  | "copy"
  | "retry"
  | "like"
  | "dislike"
  | "sparkle";

const CHAT_STYLE_KEY = "fable.chat.style";
const CHAT_IMAGE_MARKER = "fable-image:";

function getSelectedChatStyle(): ChatStyle | undefined {
  if (typeof window === "undefined") {
    return undefined;
  }

  try {
    const value = window.localStorage
      .getItem(CHAT_STYLE_KEY)
      ?.toLowerCase();

    if (
      value === "warm" ||
      value === "concise" ||
      value === "playful" ||
      value === "formal"
    ) {
      return value;
    }
  } catch {
    // Continue with the character's default speaking style.
  }

  return undefined;
}

function createId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}`;
}

function parseImageMarker(
  content: string,
): { prompt: string; imagePath: string } | null {
  const hasMarker = content.startsWith(CHAT_IMAGE_MARKER);
  const rawContent = hasMarker
    ? content.slice(CHAT_IMAGE_MARKER.length)
    : content;

  try {
    const value: unknown = JSON.parse(rawContent);

    if (!value || typeof value !== "object") {
      return null;
    }

    const data = value as {
      type?: unknown;
      prompt?: unknown;
      path?: unknown;
      imagePath?: unknown;
    };

    const imagePath =
      typeof data.imagePath === "string"
        ? data.imagePath
        : typeof data.path === "string"
          ? data.path
          : "";

    if (
      !imagePath ||
      (!hasMarker && data.type !== "fable-image")
    ) {
      return null;
    }

    return {
      prompt: typeof data.prompt === "string" ? data.prompt : "",
      imagePath,
    };
  } catch {
    return null;
  }
}

function toDisplayMessages(
  sourceMessages: Array<{
    id: string;
    role: "user" | "assistant";
    content: string;
    createdAt: string;
    type?: "text" | "image";
    imagePath?: string;
    imageUrl?: string;
    prompt?: string;
  }>,
): DisplayMessage[] {
  return sourceMessages.map((message) => {
    const image = parseImageMarker(message.content);

    if (message.type === "image" || image) {
      return {
        id: message.id,
        role: message.role,
        content: image?.prompt ?? message.prompt ?? message.content,
        createdAt: message.createdAt,
        kind: "image",
        prompt: message.prompt ?? image?.prompt ?? "",
        imagePath: message.imagePath ?? image?.imagePath,
        imageUrl: message.imageUrl,
      };
    }

    return {
      id: message.id,
      role: message.role,
      content: message.content,
      createdAt: message.createdAt,
    };
  });
}

function Icon({
  name,
  className,
}: {
  name: IconName;
  className?: string;
}) {
  const paths = {
    send: (
      <>
        <path d="m5 12 14-7-4 14-3-6-7-1Z" />
        <path d="m12 13 7-8" />
      </>
    ),
    copy: (
      <>
        <rect x="8" y="8" width="12" height="12" rx="2" />
        <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
      </>
    ),
    retry: (
      <>
        <path d="M20 7v5h-5M4 17v-5h5" />
        <path d="M5.5 9a7 7 0 0 1 11.8-2L20 12M4 12l2.7 5a7 7 0 0 0 11.8-2" />
      </>
    ),
    like: (
      <path d="M7 10v11H4V10h3Zm0 0 4.5-7A2 2 0 0 1 14 5l-1 5h5.2a2 2 0 0 1 1.9 2.5l-1.5 6A3 3 0 0 1 15.8 21H7" />
    ),
    dislike: (
      <path d="M17 14V3h3v11h-3Zm0 0-4.5 7A2 2 0 0 1 10 19l1-5H5.8a2 2 0 0 1-1.9-2.5l1.5-6A3 3 0 0 1 8.2 3H17" />
    ),
    sparkle: (
      <>
        <path d="m12 2 1.9 6.1L20 10l-6.1 1.9L12 18l-1.9-6.1L4 10l6.1-1.9L12 2Z" />
        <path d="m19 15 .9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15Z" />
      </>
    ),
  };

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("size-5", className)}
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

function ThinkingIndicator({ name }: { name: string }) {
  return (
    <div className="flex items-center gap-3 py-3" role="status">
      <span className="flex gap-1.5">
        <span className="size-1.5 animate-bounce rounded-full bg-primary [animation-delay:-0.2s]" />
        <span className="size-1.5 animate-bounce rounded-full bg-primary [animation-delay:-0.1s]" />
        <span className="size-1.5 animate-bounce rounded-full bg-primary" />
      </span>
      <span className="text-sm text-muted">{name} is thinking…</span>
    </div>
  );
}

export function ChatWorkspace({
  conversation,
  characterId,
  characterName = "Character",
  characterAvatarUrl,
  characterTagline,
  userAvatarUrl,
  starters = [],
  initialDraft = "",
  mode,
  sessionId = "",
}: {
  conversation: Conversation | GuestConversation;
  characterId: string;
  characterName?: string;
  characterAvatarUrl?: string | null;
  characterTagline?: string | null;
  userAvatarUrl?: string | null;
  starters?: string[];
  initialDraft?: string;
  mode: "auth" | "guest";
  sessionId?: string;
}) {
  const router = useRouter();
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const activeConversationIdRef = useRef(conversation.id);
  const sendingRef = useRef(false);
  const creatingConversationRef = useRef(false);
  const greetingStartedRef = useRef(false);
  const resolvingImagesRef = useRef(new Set<string>());

  const [messages, setMessages] = useState<DisplayMessage[]>(
    () => toDisplayMessages(conversation.messages),
  );
  const [draft, setDraft] = useState(initialDraft.slice(0, 4000));
  const [sending, setSending] = useState(false);
  const [generatingImage, setGeneratingImage] = useState(false);
  const [creatingConversation, setCreatingConversation] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ratings, setRatings] = useState<Record<string, Rating>>({});
  const [copied, setCopied] = useState<string | null>(null);
  const [copyError, setCopyError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  function setSendingState(value: boolean) {
    sendingRef.current = value;
    setSending(value);
  }

  function setCreatingConversationState(value: boolean) {
    creatingConversationRef.current = value;
    setCreatingConversation(value);
  }

  // Reset the workspace when navigating to another conversation.
  useEffect(() => {
    if (activeConversationIdRef.current === conversation.id) {
      return;
    }

    activeConversationIdRef.current = conversation.id;
    greetingStartedRef.current = false;

    setMessages(toDisplayMessages(conversation.messages));
    setDraft(initialDraft.slice(0, 4000));
    setError(null);
    setRatings({});
    setCopied(null);
    setCopyError(null);
    setDeleteError(null);
    setConfirmDelete(false);
  }, [conversation.id, conversation.messages, initialDraft]);

  // Resolve fresh signed URLs for saved Gallery images when a chat opens.
  // The database stores the private storage path, not an expiring URL.
  useEffect(() => {
    if (mode !== "auth") {
      return;
    }

    const unresolvedMessages = messages.filter(
      (message) =>
        message.kind === "image" &&
        message.imagePath &&
        !message.imageUrl,
    );

    for (const message of unresolvedMessages) {
      const imagePath = message.imagePath!;
      const requestKey = `${conversation.id}:${imagePath}`;

      if (resolvingImagesRef.current.has(requestKey)) {
        continue;
      }

      resolvingImagesRef.current.add(requestKey);

      void fetch("/api/images", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "resolve-chat",
          conversationId: conversation.id,
          imagePath,
        }),
      })
        .then(async (response) => {
          const payload: unknown = await response
            .json()
            .catch(() => null);

          if (!response.ok) {
            const serverError =
              payload && typeof payload === "object"
                ? (payload as { error?: unknown }).error
                : undefined;

            throw new Error(
              typeof serverError === "string"
                ? serverError
                : "Could not load the generated image.",
            );
          }

          const imageUrl =
            payload && typeof payload === "object"
              ? (payload as { imageUrl?: unknown }).imageUrl
              : undefined;

          if (typeof imageUrl !== "string" || !imageUrl) {
            throw new Error("The server did not return an image URL.");
          }

          if (
            activeConversationIdRef.current !== conversation.id
          ) {
            return;
          }

          setMessages((current) =>
            current.map((item) =>
              item.id === message.id
                ? { ...item, imageUrl }
                : item,
            ),
          );
        })
        .catch((failure: unknown) => {
          console.error("Could not resolve saved chat image", failure);
        });
    }
  }, [conversation.id, messages, mode]);

  // Scroll to the latest message.
  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages, sending]);

  // Automatically resize the message composer.
  useEffect(() => {
    const textarea = textareaRef.current;

    if (!textarea) {
      return;
    }

    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 144)}px`;
  }, [draft]);

  function persistGuestConversation(
    next: Conversation | GuestConversation,
  ) {
    if (mode !== "guest" || !sessionId) {
      return;
    }

    const guestConversation: GuestConversation = {
      id: next.id,
      characterId,
      guestSessionId: sessionId,
      messages: next.messages,
      startedAt:
        (next as GuestConversation).startedAt ??
        new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    saveGuestConversation(sessionId, guestConversation);
  }

  async function readStream(
    response: Response,
    streamingMessageId: string,
  ): Promise<Conversation | GuestConversation> {
    if (!response.body) {
      throw new Error("Your browser could not read the response stream.");
    }

    setMessages((current) => [
      ...current,
      {
        id: streamingMessageId,
        role: "assistant",
        content: "",
        createdAt: new Date().toISOString(),
      },
    ]);

    const reader = response.body.getReader();
    const decoder = new TextDecoder();

    let buffer = "";
    let completedConversation: Conversation | GuestConversation | null =
      null;
    let streamError: string | null = null;

    function processEvent(line: string) {
      const trimmedLine = line.trim();

      if (!trimmedLine) {
        return;
      }

      let event: unknown;

      try {
        event = JSON.parse(trimmedLine);
      } catch {
        throw new Error("The server sent an invalid streaming response.");
      }

      if (!event || typeof event !== "object") {
        return;
      }

      const typedEvent = event as {
        type?: unknown;
        text?: unknown;
        error?: unknown;
        conversation?: Conversation | GuestConversation;
      };

      if (typedEvent.type === "chunk") {
        if (typeof typedEvent.text !== "string") {
          return;
        }

        setMessages((current) =>
          current.map((message) =>
            message.id === streamingMessageId
              ? {
                  ...message,
                  content: message.content + typedEvent.text,
                }
              : message,
          ),
        );
      } else if (typedEvent.type === "done") {
        if (typedEvent.conversation) {
          completedConversation = typedEvent.conversation;
        }
      } else if (typedEvent.type === "error") {
        streamError =
          typeof typedEvent.error === "string"
            ? typedEvent.error
            : "The character could not generate a reply.";
      }
    }

    try {
      while (true) {
        const { done, value } = await reader.read();

        if (done) {
          break;
        }

        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          processEvent(line);

          if (streamError) {
            break;
          }
        }

        if (streamError) {
          break;
        }
      }

      buffer += decoder.decode();

      if (!streamError && buffer.trim()) {
        processEvent(buffer);
      }
    } finally {
      reader.releaseLock();
    }

    if (streamError) {
      throw new Error(streamError);
    }

    if (!completedConversation) {
      throw new Error("The character's reply could not be completed.");
    }

    return completedConversation;
  }

  function updateFromCompletedConversation(
    next: Conversation | GuestConversation,
  ) {
    setMessages(toDisplayMessages(next.messages));

    setRatings((current) =>
      Object.fromEntries(
        Object.entries(current).filter(([messageId]) =>
          next.messages.some((message) => message.id === messageId),
        ),
      ),
    );

    persistGuestConversation(next);
  }

  /**
   * Generate the character's opening greeting.
   *
   * No user message is created or submitted. The API must recognize
   * greeting=true and generate an assistant message from the configured
   * greeting options.
   */
  async function sendGreeting(retryMessageId?: string) {
    if (
      sendingRef.current ||
      creatingConversationRef.current
    ) {
      return;
    }

    sendingRef.current = true;
    setSending(true);
    setError(null);
    setCopyError(null);

    const previousMessages = messages;

    let baseMessages = messages;

    if (retryMessageId) {
      const retryIndex = messages.findIndex(
        (message) =>
          message.id === retryMessageId &&
          message.role === "assistant" &&
          message.kind !== "image",
      );

      if (retryIndex < 0) {
        setSendingState(false);
        return;
      }

      // Keep only messages before the greeting being retried.
      baseMessages = messages.slice(0, retryIndex);
    }

    const streamingMessageId = createId("greeting");

    setMessages(baseMessages);

    try {
      const body: Record<string, unknown> = {
        characterId,
        conversationId: conversation.id,
        greeting: true,
        greetings: starters.filter(
          (greeting) =>
            typeof greeting === "string" && greeting.trim().length > 0,
        ),
        chatStyle: getSelectedChatStyle(),
      };

      if (retryMessageId) {
        body.retryMessageId = retryMessageId;
        body.retry = true;
      }

      if (mode === "guest") {
        body.sessionId = sessionId;
        body.history = baseMessages.map((message) => ({
          id: message.id,
          role: message.role,
          content: message.content,
          createdAt: message.createdAt,
        }));
      }

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const payload: unknown = await response.json().catch(() => null);

        const serverError =
          payload && typeof payload === "object"
            ? (payload as { error?: unknown }).error
            : undefined;

        throw new Error(
          typeof serverError === "string"
            ? serverError
            : "Could not generate the opening greeting. Try again.",
        );
      }

      const next = await readStream(response, streamingMessageId);
      updateFromCompletedConversation(next);
    } catch (failure) {
      setMessages(previousMessages);

      setError(
        failure instanceof Error
          ? failure.message
          : "Could not generate the opening greeting. Check your connection and try again.",
      );
    } finally {
      setSendingState(false);
    }
  }

  /**
   * Generate a normal response to a user message.
   * The request lock is synchronous, preventing duplicate submissions
   * before React has time to render the sending state.
   */
  async function sendMessage(
    text: string,
    uptoIndex?: number,
    retryMessageId?: string,
  ) {
    const trimmedText = text.trim();

    if (
      !trimmedText ||
      sendingRef.current ||
      creatingConversationRef.current
    ) {
      return;
    }

    setSendingState(true);
    setGeneratingImage(false);
    setError(null);
    setCopyError(null);

    const baseMessages =
      typeof uptoIndex === "number"
        ? messages.slice(0, uptoIndex)
        : messages;

    const optimisticMessage: DisplayMessage = {
      id: createId("pending"),
      role: "user",
      content: trimmedText,
      createdAt: new Date().toISOString(),
    };

    const streamingMessageId = createId("streaming");
    const previousMessages = messages;

    setMessages([...baseMessages, optimisticMessage]);

    try {
      const body: Record<string, unknown> = {
        characterId,
        message: trimmedText,
        conversationId: conversation.id,
        chatStyle: getSelectedChatStyle(),
      };

      if (retryMessageId) {
        body.retryMessageId = retryMessageId;
        body.retry = true;
      }

      if (mode === "guest") {
        body.sessionId = sessionId;
        body.history = baseMessages.map((message) => ({
          id: message.id,
          role: message.role,
          content: message.content,
          createdAt: message.createdAt,
        }));
      }

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const payload: unknown = await response.json().catch(() => null);

        const serverError =
          payload && typeof payload === "object"
            ? (payload as { error?: unknown }).error
            : undefined;

        throw new Error(
          typeof serverError === "string"
            ? serverError
            : "Could not send the message. Try again.",
        );
      }

      const next = await readStream(response, streamingMessageId);

      updateFromCompletedConversation(next);
      setDraft("");
    } catch (failure) {
      setMessages(previousMessages);

      setError(
        failure instanceof Error
          ? failure.message
          : "Could not send the message. Check your connection and try again.",
      );
    } finally {
      setSendingState(false);
    }
  }

  /**
   * Generate an image independently of /api/chat.
   *
   * The API saves the original /imagine command as a user message,
   * then saves the generated image marker as an assistant message.
   */
  async function generateChatImage(
    prompt: string,
    originalCommand: string,
  ) {
    if (mode !== "auth") {
      setError(
        "Sign in to generate images and save them to your Gallery.",
      );
      return;
    }

    if (
      sendingRef.current ||
      creatingConversationRef.current
    ) {
      return;
    }

    const conversationContext = messages
      .filter(
        (message) =>
          message.kind !== "image" &&
          !message.content.startsWith(CHAT_IMAGE_MARKER) &&
          message.content.trim(),
      )
      .slice(-12)
      .map((message) => {
        const speaker =
          message.role === "user" ? "User" : characterName;

        return `${speaker}: ${message.content.trim()}`;
      })
      .join("\n");

    const contextParts = [
      `Character: ${characterName}.`,
      characterTagline
        ? `Character description: ${characterTagline}.`
        : "",
      conversationContext
        ? `Recent conversation:\n${conversationContext}`
        : "",
      prompt.trim()
        ? `Additional image direction: ${prompt.trim()}`
        : "Create a landscape image depicting the current scene of this conversation. Use the recent conversation to determine the scene, characters, setting, mood, and actions. Do not include written text in the image.",
    ].filter(Boolean);

    const finalPrompt = contextParts.join("\n\n").slice(0, 1800);

    setSendingState(true);
    setGeneratingImage(true);
    setError(null);
    setCopyError(null);

    try {
      const response = await fetch("/api/images", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "generate-chat",
          prompt: finalPrompt,
          userMessage: originalCommand,
          conversationId: conversation.id,
          characterId,
        }),
      });

      const payload: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        const serverError =
          payload && typeof payload === "object"
            ? (payload as { error?: unknown }).error
            : undefined;

        throw new Error(
          typeof serverError === "string"
            ? serverError
            : "Could not generate the image. Try again.",
        );
      }

      if (!payload || typeof payload !== "object") {
        throw new Error("The image service returned an invalid response.");
      }

      const result = payload as {
        userMessage?: {
          id?: unknown;
          role?: unknown;
          content?: unknown;
          createdAt?: unknown;
        };
        message?: {
          id?: unknown;
          role?: unknown;
          content?: unknown;
          createdAt?: unknown;
          type?: unknown;
          prompt?: unknown;
          imagePath?: unknown;
          imageUrl?: unknown;
        };
        imageUrl?: unknown;
        imagePath?: unknown;
      };

      const savedUserMessage = result.userMessage;
      const savedMessage = result.message;

      if (
        !savedUserMessage ||
        typeof savedUserMessage.id !== "string" ||
        savedUserMessage.role !== "user" ||
        typeof savedUserMessage.content !== "string" ||
        !savedMessage ||
        typeof savedMessage.id !== "string" ||
        savedMessage.role !== "assistant" ||
        typeof result.imageUrl !== "string" ||
        typeof result.imagePath !== "string"
      ) {
        throw new Error(
          "The image service did not return the saved conversation messages.",
        );
      }

      const marker =
        typeof savedMessage.content === "string"
          ? parseImageMarker(savedMessage.content)
          : null;

      const userDisplayMessage: DisplayMessage = {
        id: savedUserMessage.id,
        role: "user",
        content: savedUserMessage.content,
        createdAt:
          typeof savedUserMessage.createdAt === "string"
            ? savedUserMessage.createdAt
            : new Date().toISOString(),
      };

      const imageMessage: DisplayMessage = {
        id: savedMessage.id,
        role: "assistant",
        content: marker?.prompt ?? "",
        createdAt:
          typeof savedMessage.createdAt === "string"
            ? savedMessage.createdAt
            : new Date().toISOString(),
        kind: "image",
        prompt: marker?.prompt ?? finalPrompt,
        imagePath:
          typeof savedMessage.imagePath === "string"
            ? savedMessage.imagePath
            : result.imagePath,
        imageUrl: result.imageUrl,
      };

      if (activeConversationIdRef.current !== conversation.id) {
        return;
      }

      setMessages((current) => [
        ...current.filter(
          (item) =>
            item.id !== userDisplayMessage.id &&
            item.id !== imageMessage.id,
        ),
        userDisplayMessage,
        imageMessage,
      ]);

      setDraft("");
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Could not generate the image. Check your connection and try again.",
      );
    } finally {
      setGeneratingImage(false);
      setSendingState(false);
    }
  }

  // A new empty conversation automatically receives its opening greeting.
  // The server must make this operation safe against duplicate initialization.
  useEffect(() => {
    if (
      messages.length !== 0 ||
      greetingStartedRef.current ||
      sendingRef.current
    ) {
      return;
    }

    greetingStartedRef.current = true;
    void sendGreeting();
    // Only the active conversation and its message count determine
    // whether its opening greeting needs to be requested.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversation.id, messages.length]);

  function submitDraft() {
    const trimmedDraft = draft.trim();

    if (!trimmedDraft || sendingRef.current) {
      return;
    }

    const imageCommand = trimmedDraft.match(
      /^\/imagine(?:\s+([\s\S]*))?$/i,
    );

    if (imageCommand) {
      const prompt = imageCommand[1]?.trim() ?? "";

      void generateChatImage(prompt, trimmedDraft);
      return;
    }

    void sendMessage(trimmedDraft);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submitDraft();
  }

  function handleRetry(message: DisplayMessage, index: number) {
    if (
      message.role !== "assistant" ||
      message.kind === "image" ||
      sendingRef.current
    ) {
      return;
    }

    let userIndex = index - 1;

    while (
      userIndex >= 0 &&
      messages[userIndex].role !== "user"
    ) {
      userIndex--;
    }

    // An assistant message without a preceding user message is the
    // opening greeting. Retry it as a greeting, not as a user request.
    if (userIndex < 0) {
      void sendGreeting(message.id);
      return;
    }

    const userMessage = messages[userIndex];

    void sendMessage(userMessage.content, userIndex, message.id);
  }

  function setRating(messageId: string, rating: Rating) {
    setRatings((current) => {
      const next = { ...current };

      if (next[messageId] === rating) {
        delete next[messageId];
      } else {
        next[messageId] = rating;
      }

      return next;
    });
  }

  async function handleCopy(message: DisplayMessage) {
    if (message.kind === "image") {
      return;
    }

    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(message.id);
      setCopyError(null);
      window.setTimeout(() => setCopied(null), 1500);
    } catch {
      setCopyError("Could not copy this reply. Try again.");
    }
  }

  const handleNewChatAction = useCallback(async () => {
    if (
      creatingConversationRef.current ||
      sendingRef.current ||
      deleting
    ) {
      return;
    }

    setCreatingConversationState(true);
    setError(null);

    try {
      let newConversationId: string;

      if (mode === "guest") {
        const activeSessionId = sessionId || getOrCreateSessionId();

        if (!activeSessionId) {
          throw new Error("Guest session is unavailable.");
        }

        const cookieReady = await ensureGuestCookie(activeSessionId);

        if (!cookieReady) {
          throw new Error("Could not verify the guest session.");
        }

        const newConversation = createGuestConversation(
          activeSessionId,
          characterId,
        );

        newConversationId = newConversation.id;
      } else {
        const response = await fetch("/api/conversations", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ characterId }),
        });

        const payload: unknown = await response.json().catch(() => null);

        if (!response.ok) {
          const message =
            payload && typeof payload === "object"
              ? (payload as { error?: unknown }).error
              : undefined;

          throw new Error(
            typeof message === "string"
              ? message
              : "Could not create a new conversation.",
          );
        }

        const createdConversationId =
          payload && typeof payload === "object"
            ? (payload as { conversationId?: unknown }).conversationId
            : undefined;

        if (
          typeof createdConversationId !== "string" ||
          !createdConversationId
        ) {
          throw new Error("The server did not return a conversation ID.");
        }

        newConversationId = createdConversationId;
      }

      router.push(
        `/characters/${characterId}/chat/${newConversationId}`,
      );
      router.refresh();
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Could not create a new conversation. Try again.",
      );
    } finally {
      setCreatingConversationState(false);
    }
  }, [
    characterId,
    deleting,
    mode,
    router,
    sessionId,
  ]);

  // Connect the shared header menu to the existing chat actions.
  useEffect(() => {
    function handleNewChat() {
      void handleNewChatAction();
    }

    function handleDeleteChat() {
      setConfirmDelete(true);
    }

    window.addEventListener("fable:chat:new", handleNewChat);
    window.addEventListener("fable:chat:delete", handleDeleteChat);

    return () => {
      window.removeEventListener("fable:chat:new", handleNewChat);
      window.removeEventListener("fable:chat:delete", handleDeleteChat);
    };
  }, [handleNewChatAction]);

  async function handleDelete() {
    if (deleting) {
      return;
    }

    setDeleting(true);
    setDeleteError(null);

    try {
      if (mode === "guest") {
        if (!sessionId) {
          throw new Error("Missing guest session.");
        }

        deleteGuestConversation(sessionId, conversation.id);
      } else {
        const response = await fetch(
          `/api/chat?conversationId=${encodeURIComponent(conversation.id)}`,
          { method: "DELETE" },
        );

        const payload: unknown = await response.json().catch(() => null);

        if (!response.ok) {
          const message =
            payload && typeof payload === "object"
              ? ((payload as { error?: unknown }).error as
                  | string
                  | undefined)
              : undefined;

          throw new Error(message ?? "Could not delete this chat.");
        }
      }

      router.push("/chats");
      router.refresh();
    } catch (deleteFailure) {
      const message =
        deleteFailure instanceof Error
          ? deleteFailure.message
          : "Could not delete this chat. Try again.";

      setDeleteError(message);
      throw deleteFailure;
    } finally {
      setDeleting(false);
    }
  }

  // Keep the opening character interface visible until the user
  // sends their first message or generates their first image.
  const hasUserMessages = messages.some(
    (message) =>
      message.role === "user" || message.kind === "image",
  );

  // Don't render an empty assistant bubble while its response streams.
  const visibleMessages = messages.filter(
    (message) =>
      message.role === "user" ||
      message.kind === "image" ||
      message.content.trim().length > 0,
  );

  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-background">
      {/* Background decoration */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -left-48 -top-48 size-[34rem] rounded-full bg-primary/10 blur-[130px]" />
        <div className="absolute -bottom-64 -right-40 size-[38rem] rounded-full bg-blue-500/[0.08] blur-[150px]" />
        <div className="absolute left-1/2 top-1/3 size-[24rem] -translate-x-1/2 rounded-full bg-violet-500/[0.035] blur-[130px]" />
        <div className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.035)_1px,transparent_1px)] [background-size:28px_28px] opacity-30" />
      </div>

      {/* Conversation */}
      <main className="relative z-10 min-h-0 flex-1 overflow-y-auto overscroll-contain scroll-smooth px-4 pb-8 pt-4 sm:px-8 sm:pt-6 lg:px-12">
        {!hasUserMessages && (
          <section className="mx-auto flex w-full max-w-4xl flex-col items-center justify-center py-12 text-center">
            <div className="relative">
              <div className="absolute -inset-12 rounded-full bg-primary/15 blur-[70px]" />
              <div className="absolute -inset-5 rounded-full border border-primary/10" />
              <div className="relative rounded-full border border-border/70 bg-surface/70 p-2 shadow-2xl shadow-primary/10 backdrop-blur-xl">
                <Avatar src={characterAvatarUrl} alt="" size="xl" />
              </div>
              <span className="absolute -bottom-1 -right-1 flex size-9 items-center justify-center rounded-full border-4 border-background bg-primary text-primary-contrast shadow-lg shadow-primary/20">
                <Icon name="sparkle" className="size-4" />
              </span>
            </div>

            <p className="mt-8 text-xs font-semibold uppercase tracking-[0.24em] text-primary">
              Your story starts here
            </p>

            <h1 className="mt-3 text-4xl font-semibold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
              {characterName}
            </h1>

            {characterTagline && (
              <p className="mt-4 max-w-xl text-sm leading-7 text-muted sm:text-base">
                {characterTagline}
              </p>
            )}

            <p className="mt-2 max-w-lg text-sm leading-7 text-muted">
              {sending
                ? generatingImage
                  ? "Creating your image…"
                  : `${characterName} is preparing a greeting…`
                : "Start a conversation and see where it takes you."}
            </p>
          </section>
        )}

        {visibleMessages.length > 0 && (
          <div
            className="mx-auto flex w-full max-w-5xl flex-col gap-10 pb-8 sm:gap-12 lg:gap-14"
            aria-live="polite"
          >
            {hasUserMessages && (
              <h1 className="sr-only">Chat with {characterName}</h1>
            )}

            {visibleMessages.map((message) => {
              const index = messages.findIndex(
                (item) => item.id === message.id,
              );
              const isUser = message.role === "user";
              const isImage = message.kind === "image";

              return (
                <article
                  key={message.id}
                  className={cn(
                    "flex min-w-0 items-start gap-3 sm:gap-5",
                    isUser ? "justify-end" : "justify-start",
                  )}
                >
                  {!isUser && (
                    <div className="mt-1 hidden shrink-0 sm:block">
                      <Avatar src={characterAvatarUrl} alt="" size="md" />
                    </div>
                  )}

                  <div
                    className={cn(
                      "flex min-w-0 flex-col gap-2.5",
                      isUser
                        ? "max-w-[92%] items-end sm:max-w-[78%]"
                        : "w-full max-w-[94%] items-start sm:max-w-[88%]",
                    )}
                  >
                    <span className="px-1 text-xs font-medium tracking-wide text-muted">
                      {isUser ? "You" : characterName}
                    </span>

                    {isImage ? (
                      <div className="w-full max-w-3xl overflow-hidden rounded-2xl border border-border/70 bg-surface/70 shadow-xl shadow-black/20">
                        {message.imageUrl ? (
                          <a
                            href={message.imageUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="Open generated image in a new tab"
                            title="Open image"
                            className="group block cursor-zoom-in"
                          >
                            <img
                              src={message.imageUrl}
                              alt="Image generated by the character"
                              className="block aspect-[4/3] h-auto max-h-[720px] w-full object-cover transition duration-500 group-hover:scale-[1.01]"
                              loading="lazy"
                            />
                          </a>
                        ) : (
                          <div className="flex aspect-[4/3] w-full items-center justify-center bg-surface text-sm text-muted">
                            <span className="flex items-center gap-3">
                              <span className="size-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                              Loading generated image…
                            </span>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div
                        className={cn(
                          "break-words text-[15px] leading-7 sm:text-base sm:leading-8",
                          isUser
                            ? "rounded-[1.6rem] rounded-tr-md border border-primary/20 bg-primary px-5 py-3.5 text-primary-contrast shadow-lg shadow-primary/10 sm:px-6 sm:py-4"
                            : "w-full whitespace-pre-wrap text-foreground",
                        )}
                      >
                        {message.content}
                      </div>
                    )}

                    {!isUser && !isImage && (
                      <div className="flex flex-wrap items-center gap-1 pt-1 text-muted">
                        <button
                          type="button"
                          onClick={() => void handleCopy(message)}
                          aria-label="Copy response"
                          title="Copy"
                          className="inline-flex min-h-9 items-center gap-2 rounded-full px-3 text-xs font-medium transition hover:bg-surface hover:text-foreground"
                        >
                          <Icon name="copy" className="size-4" />
                          {copied === message.id ? "Copied" : "Copy"}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleRetry(message, index)}
                          aria-label="Retry response"
                          title="Try again"
                          disabled={sending}
                          className="inline-flex min-h-9 items-center gap-2 rounded-full px-3 text-xs font-medium transition hover:bg-surface hover:text-foreground disabled:opacity-40"
                        >
                          <Icon name="retry" className="size-4" />
                          Retry
                        </button>

                        <button
                          type="button"
                          aria-pressed={ratings[message.id] === "like"}
                          onClick={() => setRating(message.id, "like")}
                          aria-label="Like response"
                          title="Like"
                          className={cn(
                            "inline-flex size-9 items-center justify-center rounded-full transition hover:bg-surface hover:text-foreground",
                            ratings[message.id] === "like" &&
                              "bg-primary/10 text-primary",
                          )}
                        >
                          <Icon name="like" className="size-4" />
                        </button>

                        <button
                          type="button"
                          aria-pressed={ratings[message.id] === "dislike"}
                          onClick={() => setRating(message.id, "dislike")}
                          aria-label="Dislike response"
                          title="Dislike"
                          className={cn(
                            "inline-flex size-9 items-center justify-center rounded-full transition hover:bg-surface hover:text-foreground",
                            ratings[message.id] === "dislike" &&
                              "bg-primary/10 text-primary",
                          )}
                        >
                          <Icon name="dislike" className="size-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  {isUser && userAvatarUrl && (
                    <div className="mt-1 hidden shrink-0 sm:block">
                      <Avatar src={userAvatarUrl} alt="" size="md" />
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}

        {sending && (
          <div className="mx-auto flex w-full max-w-5xl items-start gap-3 pb-8 sm:gap-5">
            <div className="hidden shrink-0 sm:block">
              <Avatar src={characterAvatarUrl} alt="" size="md" />
            </div>

            <div className="pt-1">
              {generatingImage ? (
                <div className="flex items-center gap-3 py-3" role="status">
                  <span className="size-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                  <span className="text-sm text-muted">
                    Generating your image…
                  </span>
                </div>
              ) : (
                <ThinkingIndicator name={characterName} />
              )}
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </main>

      {/* Status and error messages */}
      {(error || copyError || deleteError) && (
        <div className="relative z-20 mx-auto w-full max-w-5xl shrink-0 space-y-2 px-4 pb-2 sm:px-8 lg:px-12">
          {error && (
            <p
              role="alert"
              className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
            >
              {error}
            </p>
          )}

          {copyError && (
            <p
              role="alert"
              className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
            >
              {copyError}
            </p>
          )}

          {deleteError && (
            <p
              role="alert"
              className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
            >
              {deleteError}
            </p>
          )}
        </div>
      )}

      {/* Message composer */}
      <footer className="relative z-20 shrink-0 px-3 pb-[max(10px,env(safe-area-inset-bottom))] pt-2 sm:px-8 sm:pb-5 lg:px-12">
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-background via-background/90 to-transparent" />

        <div className="relative mx-auto w-full max-w-4xl">
          <form
            onSubmit={handleSubmit}
            className="flex items-end gap-2 rounded-[1.6rem] border border-border/80 bg-surface/95 p-2 shadow-xl shadow-black/15 backdrop-blur-2xl transition focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-primary/10 sm:gap-3 sm:p-2.5"
          >
            <div className="min-w-0 flex-1 pl-1">
              <TextArea
                ref={textareaRef}
                label="Your message"
                visuallyHiddenLabel
                compact
                name="message"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (
                    event.key === "Enter" &&
                    !event.shiftKey &&
                    !event.nativeEvent.isComposing
                  ) {
                    event.preventDefault();

                    if (draft.trim() && !sendingRef.current) {
                      submitDraft();
                    }
                  }
                }}
                maxLength={4000}
                rows={1}
                placeholder={`Message ${characterName}…`}
                disabled={sending}
                className="min-h-12 max-h-36 border-0 bg-transparent px-2 py-3 text-[15px] shadow-none placeholder:text-muted/70 focus-visible:ring-0"
              />
            </div>

            <Button
              type="submit"
              disabled={!draft.trim() || sending}
              className={cn(
                "mb-0.5 flex size-11 shrink-0 items-center justify-center !rounded-full !p-0 shadow-lg shadow-primary/20 sm:size-12",
                "disabled:opacity-100",
                sending && "cursor-wait",
              )}
              aria-label={
                generatingImage
                  ? "Generating image"
                  : sending
                    ? "Sending message"
                    : "Send message"
              }
              aria-busy={sending}
            >
              {sending ? (
                <span
                  aria-hidden="true"
                  className="size-[18px] animate-spin rounded-full border-2 border-current border-t-transparent"
                />
              ) : (
                <Icon name="send" className="size-[18px]" />
              )}
            </Button>
          </form>

          <p className="mt-2 text-center text-[10px] text-muted/70">
            Use <span className="font-medium">/imagine</span> followed by a
            prompt to generate a landscape image.
          </p>
        </div>
      </footer>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Delete chat?"
        description={
          mode === "guest"
            ? "This conversation will be removed from this device."
            : `This conversation with ${characterName} will be permanently removed.`
        }
        confirmLabel="Delete chat"
        cancelLabel="Cancel"
        destructive
        onConfirm={handleDelete}
      />
    </div>
  );
}
