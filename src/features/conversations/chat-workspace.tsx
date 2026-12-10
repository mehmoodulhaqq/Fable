"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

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

  const infoHref = `/characters/${characterId}/info`;
  const historyHref = `/characters/${characterId}/history`;
  const styleHref = `/characters/${characterId}/style`;

  async function sendMessage(
    text: string,
    uptoIndex?: number,
    retryMessageId?: string,
  ) {
    if (!text.trim() || sending) {
      return;
    }

    setSending(true);
    setError(null);

    try {
      const baseMessages =
        typeof uptoIndex === "number" ? messages.slice(0, uptoIndex) : messages;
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
        setError(errorText);
        return;
      }

      const next =
        payload && typeof payload === "object"
          ? (payload as { conversation?: Conversation | GuestConversation })
              .conversation
          : undefined;

      if (!next) {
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
    if (previous?.role !== "user" || sending) {
      return;
    }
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
      const message = deleteFailure instanceof Error ? deleteFailure.message : "Could not delete this chat. Try again.";
      setDeleteError(message);
      throw deleteFailure;
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
      <header className="sticky top-14 z-20 -mx-3 border-b border-line bg-background/95 px-3 py-3 backdrop-blur sm:mx-0 sm:px-0">
        <div className="flex min-w-0 items-center gap-2.5">
          <Link
            href="/chats"
            aria-label="Back to chats"
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} className="size-5" aria-hidden="true">
              <path d="m15 18-6-6 6-6" />
            </svg>
          </Link>

          <Link href={infoHref} className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
            <Avatar src={characterAvatarUrl} alt="" size="md" />
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-foreground sm:text-base">{characterName}</span>
              {characterTagline ? <span className="block truncate text-sm text-muted">{characterTagline}</span> : null}
            </span>
          </Link>

          <Link href={infoHref} aria-label="Character information" className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} className="size-5" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></svg>
          </Link>
        </div>

        <div className="mt-2 flex flex-wrap items-center justify-end gap-1 sm:justify-start sm:pl-[3.25rem]">
          <Link href={historyHref} className="inline-flex min-h-9 items-center rounded-full px-3 text-sm font-medium text-muted transition-colors hover:bg-surface hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">History</Link>
          <Link href={styleHref} className="inline-flex min-h-9 items-center rounded-full px-3 text-sm font-medium text-muted transition-colors hover:bg-surface hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">Style</Link>
          <button type="button" onClick={() => setConfirmDelete(true)} disabled={deleting} className="inline-flex min-h-9 items-center rounded-full px-3 text-sm font-medium text-muted transition-colors hover:bg-danger/10 hover:text-danger disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">Delete chat</button>
        </div>
      </header>

      <div className="grid gap-4" aria-live="polite">
        {messages.length === 0 ? (
          <section className="rounded-2xl border border-line bg-surface p-5 text-center sm:p-8">
            <Avatar src={characterAvatarUrl} alt="" size="xl" className="mx-auto" />
            <h1 className="mt-4 text-balance text-xl font-semibold">Chat with {characterName}</h1>
            <p className="mx-auto mt-2 max-w-md text-pretty text-sm leading-relaxed text-muted">{characterTagline || "Say hello, share an idea, or pick a conversation starter."}</p>
            {starters.length > 0 ? (
              <div className="mt-5 grid gap-2 text-left">
                {starters.slice(0, 4).map((starter) => (
                  <button key={starter} type="button" disabled={sending} onClick={() => void sendMessage(starter)} className="rounded-xl border border-line bg-background/40 p-3.5 text-sm leading-relaxed text-foreground transition-colors hover:border-primary/40 hover:bg-surface-raised disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">{starter}</button>
                ))}
              </div>
            ) : null}
          </section>
        ) : (
          <h1 className="sr-only">Chat with {characterName}</h1>
        )}

        {messages.map((message, index) => {
          const isUser = message.role === "user";
          return (
            <article key={message.id} className={cn("flex min-w-0 items-start gap-2.5", isUser ? "justify-end" : "justify-start")}>
              {!isUser ? <Avatar src={characterAvatarUrl} alt="" size="sm" className="mt-1" /> : null}
              <div className={cn("flex min-w-0 max-w-[calc(100%-2.5rem)] flex-col gap-1.5", isUser ? "items-end" : "items-start")}>
                <span className="sr-only">{isUser ? "You said" : `${characterName} said`}</span>
                <div className={cn("break-words rounded-2xl px-4 py-2.5 text-sm leading-relaxed sm:text-base", isUser ? "rounded-tr-md bg-primary text-primary-contrast" : "rounded-tl-md border border-line bg-surface text-foreground")}>
                  <span className="whitespace-pre-line">{message.content}</span>
                </div>

                {!isUser ? (
                  <div className="flex max-w-full flex-wrap items-center gap-0.5 px-1 text-sm text-muted">
                    <button type="button" onClick={() => void handleCopy(message)} aria-label="Copy response" className="inline-flex min-h-9 items-center rounded-full px-2.5 transition-colors hover:bg-surface hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">{copied === message.id ? "Copied" : "Copy"}</button>
                    <button type="button" onClick={() => handleRetry(message, index)} aria-label="Retry response" disabled={sending} className="inline-flex min-h-9 items-center rounded-full px-2.5 transition-colors hover:bg-surface hover:text-foreground disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">Retry</button>
                    <button type="button" aria-pressed={ratings[message.id] === "like"} onClick={() => setRating(message.id, "like")} aria-label="Like response" className={cn("inline-flex min-h-9 items-center rounded-full px-2.5 transition-colors hover:bg-surface hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary", ratings[message.id] === "like" && "bg-primary/10 text-primary")}>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} className="mr-1 size-4" aria-hidden="true"><path d="M7 10v11H4V10h3Zm0 0 4.5-7A2 2 0 0 1 14 5l-1 5h5.2a2 2 0 0 1 1.9 2.5l-1.5 6A3 3 0 0 1 15.8 21H7" /></svg>Like
                    </button>
                    <button type="button" aria-pressed={ratings[message.id] === "dislike"} onClick={() => setRating(message.id, "dislike")} aria-label="Dislike response" className={cn("inline-flex min-h-9 items-center rounded-full px-2.5 transition-colors hover:bg-surface hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary", ratings[message.id] === "dislike" && "bg-danger/10 text-danger")}>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} className="mr-1 size-4" aria-hidden="true"><path d="M17 14V3h3v11h-3Zm0 0-4.5 7A2 2 0 0 1 10 19l1-5H5.8a2 2 0 0 1-1.9-2.5l1.5-6A3 3 0 0 1 8.2 3H17" /></svg>Dislike
                    </button>
                  </div>
                ) : null}
              </div>
              {isUser && userAvatarUrl ? <Avatar src={userAvatarUrl} alt="" size="sm" className="mt-1" /> : null}
            </article>
          );
        })}

        {sending ? (
          <div className="flex items-start gap-2.5" role="status"><Avatar src={characterAvatarUrl} alt="" size="sm" /><div className="rounded-2xl border border-line bg-surface px-4 py-3 text-sm text-muted">{characterName} is responding…</div></div>
        ) : null}
      </div>

      {error ? <p role="alert" className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">{error}</p> : null}
      {copyError ? <p role="alert" className="text-sm text-danger">{copyError}</p> : null}
      {deleteError ? <p role="alert" className="text-sm text-danger">{deleteError}</p> : null}
      <p className="sr-only" aria-live="polite">{copied ? "Response copied" : ""}</p>

      <form onSubmit={handleSubmit} className="sticky bottom-[calc(6.5rem+env(safe-area-inset-bottom))] z-20 grid gap-2 rounded-2xl border border-line bg-surface/95 p-3 shadow-lg backdrop-blur lg:bottom-4">
        <TextArea label="Your message" name="message" value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={4000} rows={2} disabled={sending} />
        <div className="flex items-center justify-between gap-3"><p className="text-sm text-muted">{mode === "guest" ? "Saved on this device" : "Saved to your account"}</p><Button type="submit" loading={sending} disabled={!draft.trim()}>Send</Button></div>
      </form>

      <ConfirmDialog open={confirmDelete} onOpenChange={setConfirmDelete} title="Delete chat?" description={mode === "guest" ? "This conversation will be removed from this device." : `This conversation with ${characterName} will be permanently removed.`} confirmLabel="Delete chat" cancelLabel="Cancel" destructive onConfirm={handleDelete} />
    </div>
  );
}
