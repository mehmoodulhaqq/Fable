
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { Avatar } from "@/components/avatar";
import { ConfirmDialog } from "@/components/dialogs";
import { Button, TextArea } from "@/components/form-controls";
import { cn } from "@/lib/utils";
import {
  deleteGuestConversation,
  saveGuestConversation,
  type GuestConversation,
} from "@/lib/guest-chat";
import type { Conversation } from "@/server/services/conversation-service";

interface DisplayMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

type Rating = "like" | "dislike";

function Icon({
  name,
  className,
}: {
  name: "back" | "history" | "info" | "more" | "trash" | "send" | "copy" | "retry" | "like" | "dislike" | "sparkle" | "close";
  className?: string;
}) {
  const paths = {
    back: <path d="m15 18-6-6 6-6" />,
    history: <><path d="M3 12a9 9 0 1 0 2.6-6.4L3 8" /><path d="M3 3v5h5M12 7v5l3 2" /></>,
    info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></>,
    more: <><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></>,
    trash: <><path d="M4 7h16M10 11v6M14 11v6M5 7l1 14h12l1-14M9 7V4h6v3" /></>,
    send: <><path d="m5 12 14-7-4 14-3-6-7-1Z" /><path d="m12 13 7-8" /></>,
    copy: <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></>,
    retry: <><path d="M20 7v5h-5M4 17v-5h5" /><path d="M5.5 9a7 7 0 0 1 11.8-2L20 12M4 12l2.7 5a7 7 0 0 0 11.8-2" /></>,
    like: <path d="M7 10v11H4V10h3Zm0 0 4.5-7A2 2 0 0 1 14 5l-1 5h5.2a2 2 0 0 1 1.9 2.5l-1.5 6A3 3 0 0 1 15.8 21H7" />,
    dislike: <path d="M17 14V3h3v11h-3Zm0 0-4.5 7A2 2 0 0 1 10 19l1-5H5.8a2 2 0 0 1-1.9-2.5l1.5-6A3 3 0 0 1 8.2 3H17" />,
    sparkle: <><path d="m12 2 1.9 6.1L20 10l-6.1 1.9L12 18l-1.9-6.1L4 10l6.1-1.9L12 2Z" /><path d="m19 15 .9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15Z" /></>,
    close: <path d="m18 6-12 12M6 6l12 12" />,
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
    <div className="flex items-center gap-3 py-2" role="status">
      <span className="flex gap-1">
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

  const [messages, setMessages] = useState<DisplayMessage[]>(conversation.messages);
  const [draft, setDraft] = useState(initialDraft.slice(0, 4000));
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ratings, setRatings] = useState<Record<string, Rating>>({});
  const [copied, setCopied] = useState<string | null>(null);
  const [copyError, setCopyError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const infoHref = `/characters/${characterId}/info`;
  const historyHref = `/characters/${characterId}/history`;
  const styleHref = `/characters/${characterId}/style`;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, sending]);

  async function sendMessage(
    text: string,
    uptoIndex?: number,
    retryMessageId?: string,
  ) {
    if (!text.trim() || sending) return;

    setSending(true);
    setError(null);
    setCopyError(null);

    const baseMessages =
      typeof uptoIndex === "number" ? messages.slice(0, uptoIndex) : messages;

    // Show the user's message immediately while the server generates its reply.
    const optimisticMessage: DisplayMessage = {
      id: `pending-${Date.now()}`,
      role: "user",
      content: text.trim(),
      createdAt: new Date().toISOString(),
    };

    const previousMessages = messages;

    if (!retryMessageId) {
      setMessages((current) => [...current, optimisticMessage]);
    }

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

      const payload: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        const errorText =
          payload && typeof payload === "object"
            ? ((payload as { error?: unknown }).error as string | undefined) ??
              "Could not send the message. Try again."
            : "Could not send the message. Try again.";

        setMessages(previousMessages);
        setError(errorText);
        return;
      }

      const next =
        payload && typeof payload === "object"
          ? (payload as { conversation?: Conversation | GuestConversation })
              .conversation
          : undefined;

      if (!next) {
        setMessages(previousMessages);
        setError("Could not read the reply. Try again.");
        return;
      }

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
    } catch {
      setMessages(previousMessages);
      setError("Could not send the message. Check your connection and try again.");
    } finally {
      setSending(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage(draft);
  }

  function handleRetry(message: DisplayMessage, index: number) {
    const previous = messages[index - 1];

    if (previous?.role !== "user" || sending) return;

    void sendMessage(previous.content, index - 1, message.id);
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
    <div className="relative mx-auto flex h-[calc(100dvh-5rem)] min-h-[500px] w-full max-w-5xl flex-col overflow-hidden">
      {/* Header */}
      <header className="relative z-20 flex shrink-0 items-center justify-between border-b border-border/70 bg-background/90 px-3 py-3 backdrop-blur-xl sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/chats"
            aria-label="Back to chats"
            className="flex size-10 shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-surface hover:text-foreground"
          >
            <Icon name="back" />
          </Link>

          <Link
            href={infoHref}
            className="flex min-w-0 items-center gap-3"
          >
            <Avatar src={characterAvatarUrl} alt="" size="md" />
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-foreground sm:text-base">
                {characterName}
              </span>
              <span className="block truncate text-xs text-muted">
                {characterTagline || "Character conversation"}
              </span>
            </span>
          </Link>
        </div>

        <div className="relative flex shrink-0 items-center gap-1">
          <Link
            href={historyHref}
            aria-label="Chat history"
            title="History"
            className="flex size-10 items-center justify-center rounded-full text-muted transition hover:bg-surface hover:text-foreground"
          >
            <Icon name="history" />
          </Link>

          <Link
            href={infoHref}
            aria-label="Character information"
            title="Character information"
            className="flex size-10 items-center justify-center rounded-full text-muted transition hover:bg-surface hover:text-foreground"
          >
            <Icon name="info" />
          </Link>

          <button
            type="button"
            onClick={() => setMenuOpen((value) => !value)}
            aria-expanded={menuOpen}
            aria-label="More chat options"
            className="flex size-10 items-center justify-center rounded-full text-muted transition hover:bg-surface hover:text-foreground"
          >
            <Icon name="more" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-12 z-50 w-48 rounded-2xl border border-border bg-surface p-1.5 shadow-xl">
              <Link
                href={styleHref}
                onClick={() => setMenuOpen(false)}
                className="block rounded-xl px-3 py-2.5 text-sm text-foreground transition hover:bg-surface-raised"
              >
                Chat style
              </Link>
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
          )}
        </div>
      </header>

      {/* Conversation area */}
      <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-6 sm:px-6 sm:py-8">
        {messages.length === 0 ? (
          <section className="mx-auto flex min-h-full max-w-xl flex-col items-center justify-center py-10 text-center">
            <div className="relative">
              <div className="absolute -inset-8 rounded-full bg-primary/10 blur-3xl" />
              <div className="relative rounded-full border border-border bg-surface p-2 shadow-lg">
                <Avatar src={characterAvatarUrl} alt="" size="xl" />
              </div>
              <span className="absolute -bottom-1 -right-1 flex size-8 items-center justify-center rounded-full border-4 border-background bg-primary text-primary-contrast">
                <Icon name="sparkle" className="size-4" />
              </span>
            </div>

            <p className="mt-6 text-xs font-semibold uppercase tracking-[0.2em] text-primary">
              Your story starts here
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              {characterName}
            </h1>
            {characterTagline && (
              <p className="mt-3 max-w-md text-sm leading-6 text-muted">
                {characterTagline}
              </p>
            )}
            <p className="mt-2 max-w-md text-sm leading-6 text-muted">
              Start a conversation and see where it takes you.
            </p>

            {starters.length > 0 && (
              <div className="mt-8 grid w-full max-w-lg gap-2 sm:grid-cols-2">
                {starters.slice(0, 4).map((starter) => (
                  <button
                    key={starter}
                    type="button"
                    disabled={sending}
                    onClick={() => void sendMessage(starter)}
                    className="group flex min-h-14 items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-4 py-3 text-left text-sm leading-5 text-foreground transition hover:border-primary/40 hover:bg-surface-raised disabled:opacity-50"
                  >
                    <span>{starter}</span>
                    <span className="text-muted transition group-hover:translate-x-0.5 group-hover:text-primary">
                      ↗
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>
        ) : (
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 sm:gap-10" aria-live="polite">
            <h1 className="sr-only">Chat with {characterName}</h1>

            {messages.map((message, index) => {
              const isUser = message.role === "user";

              return (
                <article
                  key={message.id}
                  className={cn(
                    "flex min-w-0 items-start gap-3 sm:gap-4",
                    isUser ? "justify-end" : "justify-start",
                  )}
                >
                  {!isUser && (
                    <div className="mt-0.5 shrink-0">
                      <Avatar src={characterAvatarUrl} alt="" size="md" />
                    </div>
                  )}

                  <div
                    className={cn(
                      "flex min-w-0 flex-col gap-2",
                      isUser
                        ? "max-w-[88%] items-end sm:max-w-[78%]"
                        : "max-w-[92%] flex-1 items-start sm:max-w-[85%]",
                    )}
                  >
                    <span className="px-1 text-xs font-medium text-muted">
                      {isUser ? "You" : characterName}
                    </span>

                    <div
                      className={cn(
                        "break-words text-[15px] leading-7 sm:text-base sm:leading-8",
                        isUser
                          ? "rounded-3xl rounded-tr-md bg-primary px-4 py-3 text-primary-contrast sm:px-5"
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
                          className="inline-flex min-h-9 items-center gap-2 rounded-full px-2.5 text-xs font-medium transition hover:bg-surface hover:text-foreground"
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
                          className="inline-flex min-h-9 items-center gap-2 rounded-full px-2.5 text-xs font-medium transition hover:bg-surface hover:text-foreground disabled:opacity-40"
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
                            ratings[message.id] === "like" && "bg-primary/10 text-primary",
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
                            ratings[message.id] === "dislike" && "bg-danger/10 text-danger",
                          )}
                        >
                          <Icon name="dislike" className="size-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  {isUser && userAvatarUrl && (
                    <div className="mt-0.5 shrink-0">
                      <Avatar src={userAvatarUrl} alt="" size="md" />
                    </div>
                  )}
                </article>
              );
            })}

            {sending && (
              <div className="flex items-start gap-3 sm:gap-4">
                <Avatar src={characterAvatarUrl} alt="" size="md" />
                <div className="pt-2">
                  <ThinkingIndicator name={characterName} />
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>
        )}
      </main>

      {/* Errors */}
      <div className="mx-auto w-full max-w-3xl space-y-2 px-3 sm:px-6">
        {error && (
          <p role="alert" className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
            {error}
          </p>
        )}
        {copyError && (
          <p role="alert" className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
            {copyError}
          </p>
        )}
        {deleteError && (
          <p role="alert" className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
            {deleteError}
          </p>
        )}
      </div>

      {/* Composer */}
      <div className="relative z-10 shrink-0 bg-background/95 px-3 pb-3 pt-3 backdrop-blur-xl sm:px-6 sm:pb-4">
        <div className="mx-auto w-full max-w-3xl">
          <form
            onSubmit={handleSubmit}
            className="rounded-[1.7rem] border border-border bg-surface p-2 shadow-[0_8px_35px_-12px_rgba(0,0,0,0.2)] transition focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-primary/10 sm:p-3"
          >
            <TextArea
              label="Your message"
              name="message"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              maxLength={4000}
              rows={2}
              disabled={sending}
            />

            <div className="flex items-center justify-between gap-3 px-2 pb-1 pt-2">
              <div className="flex min-w-0 items-center gap-2">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Icon name="sparkle" className="size-4" />
                </span>
                <span className="truncate text-xs text-muted">
                  {mode === "guest"
                    ? "Saved on this device"
                    : "Private conversation"}
                </span>
              </div>

              <Button
                type="submit"
                loading={sending}
                disabled={!draft.trim() || sending}
                className="shrink-0"
              >
                Send
                <Icon name="send" className="ml-2 size-4" />
              </Button>
            </div>
          </form>

          <p className="mt-2 text-center text-[11px] text-muted">
            AI characters can make mistakes. Enjoy the conversation.
          </p>
        </div>
      </div>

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
