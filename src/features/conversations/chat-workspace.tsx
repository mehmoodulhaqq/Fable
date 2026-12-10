"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Button, TextArea } from "@/components/form-controls";
import {
  deleteGuestConversation,
  saveGuestConversation,
  type GuestConversation,
} from "@/lib/guest-chat";
import type { Conversation } from "@/server/services/conversation-service";
import { cn } from "@/lib/utils";

interface DisplayMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

export function ChatWorkspace({
  conversation,
  characterId,
  characterName,
  mode,
  sessionId = "",
}: {
  conversation: Conversation | GuestConversation;
  characterId: string;
  characterName?: string;
  mode: "auth" | "guest";
  sessionId?: string;
}) {
  const router = useRouter();
  const [messages, setMessages] = useState<DisplayMessage[]>(conversation.messages);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ratings, setRatings] = useState<Record<string, "like" | "dislike">>({});
  const [copied, setCopied] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function sendMessage(text: string, uptoIndex?: number) {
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
      if (mode === "guest") {
        body.sessionId = sessionId;
        body.history = baseMessages.map((m) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          createdAt: m.createdAt,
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
              "Could not send the message."
            : "Could not send the message.";
        setError(errorText);
        return;
      }

      const next =
        payload && typeof payload === "object"
          ? (payload as { conversation?: Conversation | GuestConversation }).conversation
          : undefined;

      if (!next) {
        setError("Could not read the reply.");
        return;
      }

      setMessages(next.messages);

      if (mode === "guest" && sessionId) {
        const guestConversation: GuestConversation = {
          id: next.id,
          characterId,
          guestSessionId: sessionId,
          messages: next.messages,
          startedAt: (next as GuestConversation).startedAt ?? new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        saveGuestConversation(sessionId, guestConversation);
      }

      setDraft("");
    } catch {
      setError("Could not send the message. Check your connection.");
    } finally {
      setSending(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage(draft);
  }

  function handleRetry(message: DisplayMessage, index: number) {
    // Retry regenerates the assistant reply for the preceding user message.
    const previous = messages[index - 1];
    if (previous?.role !== "user") {
      return;
    }
    void sendMessage(previous.content, index - 1);
  }

  async function handleCopy(message: DisplayMessage) {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(message.id);
      window.setTimeout(() => setCopied(null), 1500);
    } catch {
      // Clipboard may be unavailable; ignore.
    }
  }

  function handleDelete() {
    if (mode !== "guest" || !sessionId) {
      router.push("/chats");
      return;
    }
    setDeleting(true);
    deleteGuestConversation(sessionId, conversation.id);
    router.push("/chats");
    router.refresh();
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid gap-0.5">
          <h1 className="text-2xl font-semibold tracking-tight">
            {characterName ? `Chat with ${characterName}` : "Conversation"}
          </h1>
          <p className="text-sm text-muted/70">
            {mode === "guest"
              ? "Your guest conversation is saved on this device."
              : "Messages you share with this character, in order."}
          </p>
        </div>
        <button
          type="button"
          onClick={handleDelete}
          disabled={deleting}
          className="inline-flex min-h-10 items-center rounded-full border border-line bg-surface px-4 text-sm font-medium text-foreground transition-colors hover:border-danger/40 hover:text-danger"
        >
          Delete chat
        </button>
      </div>

      <div className="grid gap-3">
        {messages.length === 0 ? (
          <p className="text-sm text-muted">
            No messages yet. Say hello to start the conversation.
          </p>
        ) : null}
        {messages.map((message, index) => (
          <div
            key={message.id}
            className={cn(
              "flex",
              message.role === "user" ? "justify-end" : "justify-start",
            )}
          >
            <div className="flex max-w-[88%] flex-col gap-1.5 sm:max-w-[75%]">
              <div
                className={cn(
                  "rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
                  message.role === "user"
                    ? "bg-primary text-primary-contrast"
                    : "border border-line bg-surface text-foreground",
                )}
              >
                <span className="whitespace-pre-line">{message.content}</span>
              </div>

              {message.role === "assistant" ? (
                <div className="flex flex-wrap items-center gap-1 px-1 text-xs text-muted">
                  <button
                    type="button"
                    onClick={() => void handleCopy(message)}
                    className="rounded-full px-2 py-1 transition-colors hover:bg-surface hover:text-foreground"
                  >
                    {copied === message.id ? "Copied" : "Copy"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRetry(message, index)}
                    disabled={sending}
                    className="rounded-full px-2 py-1 transition-colors hover:bg-surface hover:text-foreground disabled:opacity-50"
                  >
                    Retry
                  </button>
                  <button
                    type="button"
                    aria-pressed={ratings[message.id] === "like"}
                    onClick={() =>
                      setRatings((current) => ({
                        ...current,
                        [message.id]: current[message.id] === "like" ? undefined as never : "like",
                      }))
                    }
                    className={cn(
                      "rounded-full px-2 py-1 transition-colors hover:bg-surface",
                      ratings[message.id] === "like" && "text-primary",
                    )}
                  >
                    Like
                  </button>
                  <button
                    type="button"
                    aria-pressed={ratings[message.id] === "dislike"}
                    onClick={() =>
                      setRatings((current) => ({
                        ...current,
                        [message.id]: current[message.id] === "dislike" ? undefined as never : "dislike",
                      }))
                    }
                    className={cn(
                      "rounded-full px-2 py-1 transition-colors hover:bg-surface",
                      ratings[message.id] === "dislike" && "text-danger",
                    )}
                  >
                    Dislike
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        ))}
      </div>

      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}

      <form onSubmit={handleSubmit} className="sticky bottom-20 grid gap-2 rounded-xl border border-line bg-surface/95 p-3 backdrop-blur">
        <TextArea
          label="Your message"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          rows={2}
          disabled={sending}
        />
        <div className="flex justify-end">
          <Button type="submit" loading={sending} disabled={!draft.trim()}>
            Send
          </Button>
        </div>
      </form>
    </div>
  );
}
