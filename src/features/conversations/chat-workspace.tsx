"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";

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
import { CharacterWorkspaceNav } from "@/components/character-workspace-nav";

interface DisplayMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

type Rating = "like" | "dislike";

type IconName =
  | "back"
  | "history"
  | "info"
  | "memory"
  | "more"
  | "trash"
  | "send"
  | "copy"
  | "retry"
  | "like"
  | "dislike"
  | "sparkle"
  | "plus";

function Icon({
  name,
  className,
}: {
  name: IconName;
  className?: string;
}) {
  const paths = {
    back: <path d="m15 18-6-6 6-6" />,
    history: (
      <>
        <path d="M3 12a9 9 0 1 0 2.6-6.4L3 8" />
        <path d="M3 3v5h5M12 7v5l3 2" />
      </>
    ),
    info: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v5M12 8h.01" />
      </>
    ),
    memory: (
      <>
        <path d="M9 3a3 3 0 0 0-3 3 3 3 0 0 0-2 5.5A3.5 3.5 0 0 0 7 17h2V3Z" />
        <path d="M15 3a3 3 0 0 1 3 3 3 3 0 0 1 2 5.5A3.5 3.5 0 0 1 17 17h-2V3Z" />
        <path d="M9 7h2m2 0h2M9 12h2m2 0h2M9 17h2m2 0h2M12 3v18" />
      </>
    ),
    more: (
      <>
        <circle cx="5" cy="12" r="1" />
        <circle cx="12" cy="12" r="1" />
        <circle cx="19" cy="12" r="1" />
      </>
    ),
    trash: (
      <>
        <path d="M4 7h16M10 11v6M14 11v6M5 7l1 14h12l1-14M9 7V4h6v3" />
      </>
    ),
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
    plus: <path d="M12 5v14M5 12h14" />,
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

  const [messages, setMessages] = useState<DisplayMessage[]>(
    conversation.messages,
  );
  const [draft, setDraft] = useState(initialDraft.slice(0, 4000));
  const [sending, setSending] = useState(false);
  const [creatingConversation, setCreatingConversation] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ratings, setRatings] = useState<Record<string, Rating>>({});
  const [copied, setCopied] = useState<string | null>(null);
  const [copyError, setCopyError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const memoryHref = `/characters/${characterId}/memory`;
  const infoHref = `/characters/${characterId}/info`;
  const styleHref = `/characters/${characterId}/style`;

  // Reset the workspace when navigating to another conversation.
  useEffect(() => {
    if (activeConversationIdRef.current === conversation.id) {
      return;
    }

    activeConversationIdRef.current = conversation.id;

    setMessages(conversation.messages);
    setDraft(initialDraft.slice(0, 4000));
    setError(null);
    setRatings({});
    setCopied(null);
    setCopyError(null);
    setDeleteError(null);
    setMenuOpen(false);
    setConfirmDelete(false);
  }, [conversation.id, conversation.messages, initialDraft]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages, sending]);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 144)}px`;
  }, [draft]);

  async function handleNewChat() {
    if (creatingConversation || sending || deleting) return;

    setCreatingConversation(true);
    setError(null);
    setMenuOpen(false);

    try {
      let newConversationId: string;

      if (mode === "guest") {
        const activeSessionId = sessionId || getOrCreateSessionId();

        ensureGuestCookie(activeSessionId);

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
      setCreatingConversation(false);
    }
  }

  async function sendMessage(
    text: string,
    uptoIndex?: number,
    retryMessageId?: string,
  ) {
    if (!text.trim() || sending || creatingConversation) return;

    setSending(true);
    setError(null);
    setCopyError(null);

    const baseMessages =
      typeof uptoIndex === "number" ? messages.slice(0, uptoIndex) : messages;

    const optimisticMessage: DisplayMessage = {
      id: `pending-${Date.now()}`,
      role: "user",
      content: text.trim(),
      createdAt: new Date().toISOString(),
    };

    const streamingMessageId = `streaming-${Date.now()}`;
    const previousMessages = messages;

    // For normal messages, append the new user message.
    // For retries, replace the old response and later messages immediately.
    setMessages([...baseMessages, optimisticMessage]);

    try {
      const body: Record<string, unknown> = {
        characterId,
        message: text.trim(),
        conversationId: conversation.id,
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
        const responseText = await response.text();
        let errorText = "Could not send the message. Try again.";

        try {
          const payload: unknown = JSON.parse(responseText);

          if (payload && typeof payload === "object") {
            const serverError = (payload as { error?: unknown }).error;

            if (typeof serverError === "string") {
              errorText = serverError;
            }
          }
        } catch {
          // Keep the fallback error message when the response is not JSON.
        }

        setMessages(previousMessages);
        setError(errorText);
        return;
      }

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
      let completedConversation: Conversation | GuestConversation | null = null;
      let streamError: string | null = null;

      function processEvent(line: string) {
        const trimmedLine = line.trim();

        if (!trimmedLine) return;

        let event: unknown;

        try {
          event = JSON.parse(trimmedLine);
        } catch {
          throw new Error("The server sent an invalid streaming response.");
        }

        if (!event || typeof event !== "object") return;

        const typedEvent = event as {
          type?: unknown;
          text?: unknown;
          error?: unknown;
          conversation?: Conversation | GuestConversation;
        };

        if (typedEvent.type === "chunk") {
          if (typeof typedEvent.text !== "string") return;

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

          if (done) break;

          buffer += decoder.decode(value, { stream: true });

          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            processEvent(line);

            if (streamError) break;
          }

          if (streamError) break;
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

      const next = completedConversation;

      setMessages(next.messages);

      setRatings((current) =>
        Object.fromEntries(
          Object.entries(current).filter(([messageId]) =>
            next.messages.some((message) => message.id === messageId),
          ),
        ),
      );

      if (mode === "guest" && sessionId) {
        const guestConversation: GuestConversation = {
          id: next.id,
          characterId,
          guestSessionId: sessionId,
          messages: next.messages,
          startedAt:
            (next as GuestConversation).startedAt ?? new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        saveGuestConversation(sessionId, guestConversation);
      }

      setDraft("");
    } catch (failure) {
      setMessages(previousMessages);

      setError(
        failure instanceof Error
          ? failure.message
          : "Could not send the message. Check your connection and try again.",
      );
    } finally {
      setSending(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage(draft);
  }

  // Find the nearest preceding user message, rather than assuming
  // it is immediately before the assistant response.
  function handleRetry(message: DisplayMessage, index: number) {
    if (message.role !== "assistant" || sending) return;

    let userIndex = index - 1;

    while (userIndex >= 0 && messages[userIndex].role !== "user") {
      userIndex--;
    }

    if (userIndex < 0) return;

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
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(message.id);
      setCopyError(null);
      window.setTimeout(() => setCopied(null), 1500);
    } catch {
      setCopyError("Could not copy this reply. Try again.");
    }
  }

  async function handleDelete() {
    if (deleting) return;

    setDeleting(true);
    setDeleteError(null);

    try {
      if (mode === "guest") {
        if (!sessionId) throw new Error("Missing guest session.");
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
              ? ((payload as { error?: unknown }).error as string | undefined)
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

  return (
    <div className="fixed inset-0 z-[100] flex h-[100dvh] w-screen flex-col overflow-hidden bg-background">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -left-48 -top-48 size-[34rem] rounded-full bg-primary/10 blur-[130px]" />
        <div className="absolute -bottom-64 -right-40 size-[38rem] rounded-full bg-blue-500/[0.08] blur-[150px]" />
        <div className="absolute left-1/2 top-1/3 size-[24rem] -translate-x-1/2 rounded-full bg-violet-500/[0.035] blur-[130px]" />
        <div className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.035)_1px,transparent_1px)] [background-size:28px_28px] opacity-30" />
      </div>

      {/* Character header */}
      <header className="relative z-30 flex min-h-[68px] shrink-0 items-center justify-between gap-3 px-3 sm:min-h-[76px] sm:px-6 lg:px-10">
        <div className="flex min-w-0 items-center gap-2 sm:gap-4">
          <Link
            href="/chats"
            aria-label="Back to chats"
            title="Back to chats"
            className="flex size-10 shrink-0 items-center justify-center rounded-full border border-border/60 bg-surface/50 text-muted backdrop-blur-xl transition hover:border-primary/30 hover:bg-surface hover:text-foreground sm:size-11"
          >
            <Icon name="back" />
          </Link>

          <Link
            href={infoHref}
            className="group flex min-w-0 items-center gap-2.5 rounded-full transition sm:gap-3"
          >
            <div className="relative shrink-0">
              <Avatar src={characterAvatarUrl} alt="" size="md" />
              <span className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-background bg-emerald-400" />
            </div>

            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-foreground transition group-hover:text-primary sm:text-base">
                {characterName}
              </span>
              <span className="block truncate text-xs text-muted">
                {characterTagline || "Character conversation"}
              </span>
            </span>
          </Link>
        </div>

        <div className="relative flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setMenuOpen((value) => !value)}
            aria-expanded={menuOpen}
            aria-label="More chat options"
            className={cn(
              "flex size-10 items-center justify-center rounded-full text-muted transition hover:bg-surface hover:text-foreground sm:size-11",
              menuOpen && "bg-surface text-foreground",
            )}
          >
            <Icon name="more" />
          </button>

          {menuOpen && (
            <>
              <button
                type="button"
                aria-label="Close options menu"
                className="fixed inset-0 z-40 cursor-default"
                onClick={() => setMenuOpen(false)}
              />

              <div className="absolute right-0 top-12 z-50 w-56 rounded-2xl border border-border/70 bg-surface/95 p-1.5 shadow-2xl shadow-black/20 backdrop-blur-2xl">
                <Link
                  href={styleHref}
                  onClick={() => setMenuOpen(false)}
                  className="block rounded-xl px-3 py-2.5 text-sm text-foreground transition hover:bg-surface-raised"
                >
                  Chat style
                </Link>

                <button
                  type="button"
                  onClick={() => void handleNewChat()}
                  disabled={creatingConversation || sending || deleting}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm text-foreground transition hover:bg-surface-raised disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {creatingConversation ? (
                    <span
                      aria-hidden="true"
                      className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
                    />
                  ) : (
                    <Icon name="plus" className="size-4" />
                  )}
                  {creatingConversation ? "Creating new chat…" : "New chat"}
                </button>

                <div className="my-1 border-t border-border/70" />

                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setConfirmDelete(true);
                  }}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm text-danger transition hover:bg-danger/10"
                >
                  <Icon name="trash" className="size-4" />
                  Delete conversation
                </button>
              </div>
            </>
          )}
        </div>
      </header>

      {/* Character navigation */}
      <CharacterWorkspaceNav
        characterId={characterId}
        conversationId={conversation.id}
      />

      {/* Conversation */}
      <main className="relative z-10 min-h-0 flex-1 overflow-y-auto overscroll-contain scroll-smooth px-4 pb-8 pt-4 sm:px-8 sm:pt-6 lg:px-12">
        {messages.length === 0 ? (
          <section className="mx-auto flex min-h-full w-full max-w-4xl flex-col items-center justify-center py-12 text-center">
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
              Start a conversation and see where it takes you.
            </p>

            {starters.length > 0 && (
              <div className="mt-10 grid w-full max-w-3xl gap-3 sm:grid-cols-2">
                {starters.slice(0, 4).map((starter, index) => (
                  <button
                    key={starter}
                    type="button"
                    disabled={sending}
                    onClick={() => void sendMessage(starter)}
                    className="group flex min-h-[76px] items-center justify-between gap-4 rounded-2xl border border-border/70 bg-surface/40 px-5 py-4 text-left text-sm leading-6 text-foreground backdrop-blur-xl transition duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:bg-surface/80 hover:shadow-lg hover:shadow-primary/5 disabled:opacity-50 sm:px-6"
                  >
                    <span className="flex min-w-0 items-center gap-4">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-xs font-semibold text-primary">
                        0{index + 1}
                      </span>
                      <span>{starter}</span>
                    </span>

                    <span className="shrink-0 text-muted transition group-hover:translate-x-1 group-hover:text-primary">
                      ↗
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>
        ) : (
          <div
            className="mx-auto flex w-full max-w-5xl flex-col gap-10 pb-8 sm:gap-12 lg:gap-14"
            aria-live="polite"
          >
            <h1 className="sr-only">Chat with {characterName}</h1>

            {messages.map((message, index) => {
              const isUser = message.role === "user";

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

                    {!isUser && (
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
                              "bg-danger/10 text-danger",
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

            {sending && (
              <div className="flex items-start gap-3 sm:gap-5">
                <div className="hidden shrink-0 sm:block">
                  <Avatar src={characterAvatarUrl} alt="" size="md" />
                </div>

                <div className="pt-1">
                  <ThinkingIndicator name={characterName} />
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>
        )}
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

                    if (draft.trim() && !sending) {
                      void sendMessage(draft);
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
              aria-label={sending ? "Sending message" : "Send message"}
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
            AI characters can make mistakes.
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