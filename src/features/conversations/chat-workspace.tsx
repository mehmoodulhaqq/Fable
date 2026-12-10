"use client";

import { useState, type FormEvent } from "react";
import { Button, TextArea } from "@/components/form-controls";
import type { Conversation } from "@/server/services/conversation-service";

export function ChatWorkspace({
  conversation,
  characterId,
}: {
  conversation: Conversation;
  characterId: string;
}) {
  const [messages, setMessages] = useState(conversation.messages);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = draft.trim();

    if (!message || sending) {
      return;
    }

    setSending(true);
    setError(null);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ characterId, message }),
      });
      const payload: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        const errorText =
          payload && typeof payload === "object"
            ? ((payload as { error?: unknown }).error as string | undefined) ??
              "Could not send the message."
            : null;

        setError(errorText ?? "Could not send the message.");
        return;
      }

      const next =
        payload && typeof payload === "object"
          ? (payload as { conversation?: Conversation }).conversation
          : undefined;

      if (next) {
        setMessages(next.messages);
        setDraft("");
      }
    } catch {
      setError("Could not send the message. Check your connection.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="grid gap-5">
      <div className="grid gap-0.5">
        <h1 className="text-2xl font-semibold tracking-tight">Conversation</h1>
        <p className="text-sm text-muted">
          Messages you share with this character, in order.
        </p>
      </div>

      <div className="grid gap-2.5">
        {messages.length === 0 ? (
          <p className="text-sm text-muted">
            No messages yet. Say hello to start the conversation.
          </p>
        ) : null}
        {messages.map((message) => (
          <div
            key={message.id}
            className={
              message.role === "user"
                ? "flex justify-end"
                : "flex justify-start"
            }
          >
            <div
              className={
                message.role === "user"
                  ? "max-w-[85%] rounded-2xl bg-primary px-4 py-2 text-sm text-primary-contrast"
                  : "max-w-[85%] rounded-2xl border border-line bg-surface px-4 py-2 text-sm"
              }
            >
              <span className="whitespace-pre-line">{message.content}</span>
            </div>
          </div>
        ))}
      </div>

      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}

      <form onSubmit={handleSubmit} className="grid gap-2">
        <TextArea
          label="Your message"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          rows={2}
          disabled={sending}
        />
        <Button type="submit" loading={sending} disabled={!draft.trim()}>
          Send
        </Button>
      </form>
    </div>
  );
}
