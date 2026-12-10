"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { EmptyState } from "@/components/feedback-states";
import { ChatWorkspace } from "@/features/conversations/chat-workspace";
import {
  createGuestConversation,
  ensureGuestCookie,
  getGuestConversation,
  getOrCreateSessionId,
  listGuestConversations,
  type GuestConversation,
} from "@/lib/guest-chat";

/** Ensures a guest session, creates a new conversation, then opens it. */
export function GuestChatStart({ characterId }: { characterId: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) {
      return;
    }
    started.current = true;
    let cancelled = false;
    void (async () => {
      try {
        const sessionId = getOrCreateSessionId();
        if (!sessionId) {
          throw new Error("Guest storage is unavailable.");
        }
        await ensureGuestCookie(sessionId);
        const conversation = createGuestConversation(sessionId, characterId);
        if (!cancelled) {
          router.replace(`/characters/${characterId}/chat/${conversation.id}`);
        }
      } catch {
        if (!cancelled) {
          setError("Could not start a guest conversation. Please try again.");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [characterId, router]);

  if (error) {
    return (
      <section className="mx-auto max-w-md p-6">
        <EmptyState title="Could not start the chat" description={error} />
      </section>
    );
  }

  return (
    <section className="mx-auto flex max-w-md flex-col items-center gap-3 p-10 text-center">
      <span
        role="status"
        className="size-7 animate-spin rounded-full border-2 border-surface-raised border-t-primary"
      >
        <span className="sr-only">Starting your chat</span>
      </span>
      <p className="text-sm text-muted">Starting your conversation…</p>
    </section>
  );
}

/** Loads a guest conversation from localStorage and renders the chat. */
export function GuestChatView({
  characterId,
  conversationId,
  characterName,
}: {
  characterId: string;
  conversationId: string;
  characterName?: string;
}) {
  const [sessionId, setSessionId] = useState("");
  const [conversation, setConversation] = useState<GuestConversation | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const id = getOrCreateSessionId();
    void ensureGuestCookie(id).finally(() => {
      setSessionId(id);
      setConversation(getGuestConversation(id, conversationId));
      setReady(true);
    });
  }, [conversationId]);

  if (!ready) {
    return (
      <section className="mx-auto flex max-w-md flex-col items-center gap-3 p-10 text-center">
        <span
          role="status"
          className="size-7 animate-spin rounded-full border-2 border-surface-raised border-t-primary"
        >
          <span className="sr-only">Loading conversation</span>
        </span>
        <p className="text-sm text-muted">Loading your conversation…</p>
      </section>
    );
  }

  if (!conversation) {
    return (
      <section className="mx-auto max-w-md p-6">
        <EmptyState
          title="Conversation not found"
          description="This guest conversation is not available in this browser session."
        />
      </section>
    );
  }

  return (
    <ChatWorkspace
      conversation={conversation}
      characterId={characterId}
      characterName={characterName}
      mode="guest"
      sessionId={sessionId}
    />
  );
}

function conversationSummary(conv: GuestConversation) {
  const last = conv.messages[conv.messages.length - 1];
  return {
    count: conv.messages.length,
    preview: last ? last.content.slice(0, 60) : "No messages yet",
  };
}

/** Chats list for guests, read from localStorage. */
export function GuestChatsList({
  characterNames,
}: {
  characterNames: Record<string, string>;
}) {
  const [conversations, setConversations] = useState<GuestConversation[] | null>(null);

  useEffect(() => {
    const sessionId = getOrCreateSessionId();
    void ensureGuestCookie(sessionId).then(() => {
      setConversations(listGuestConversations(sessionId));
    });
  }, []);

  if (conversations === null) {
    return (
      <section className="mx-auto flex max-w-md flex-col items-center gap-3 p-10 text-center">
        <span
          role="status"
          className="size-7 animate-spin rounded-full border-2 border-surface-raised border-t-primary"
        >
          <span className="sr-only">Loading chats</span>
        </span>
      </section>
    );
  }

  if (conversations.length === 0) {
    return (
      <EmptyState
        title="No conversations yet"
        description="Start a chat from any character and it will appear here."
      />
    );
  }

  return (
    <ul className="mx-auto grid w-full max-w-3xl gap-2.5">
      {conversations.map((conversation) => {
        const summary = conversationSummary(conversation);
        return (
          <li key={conversation.id}>
            <Link
              href={`/characters/${conversation.characterId}/chat/${conversation.id}`}
              className="grid gap-1 rounded-lg border border-border bg-surface p-4 transition-colors hover:border-primary/50 hover:bg-surface-raised"
            >
              <span className="text-sm font-semibold text-foreground">
                {characterNames[conversation.characterId] ?? "A character"}
              </span>
              <span className="text-xs text-muted">
                {summary.count} message{summary.count === 1 ? "" : "s"}
                {summary.preview ? ` · Last: ${summary.preview}` : ""}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Per-character history list for guests. */
export function GuestHistoryList({ characterId }: { characterId: string }) {
  const [conversations, setConversations] = useState<GuestConversation[] | null>(null);

  useEffect(() => {
    const sessionId = getOrCreateSessionId();
    void ensureGuestCookie(sessionId).then(() => {
      setConversations(
        listGuestConversations(sessionId).filter(
          (conv) => conv.characterId === characterId,
        ),
      );
    });
  }, [characterId]);

  if (conversations === null) {
    return (
      <section className="mx-auto flex max-w-md flex-col items-center gap-3 p-10 text-center">
        <span
          role="status"
          className="size-7 animate-spin rounded-full border-2 border-surface-raised border-t-primary"
        >
          <span className="sr-only">Loading history</span>
        </span>
      </section>
    );
  }

  if (conversations.length === 0) {
    return (
      <EmptyState
        title="No conversations yet"
        description="Conversations with this character will appear here."
      />
    );
  }

  return (
    <ul className="mx-auto grid w-full max-w-3xl gap-2.5">
      {conversations.map((conversation) => {
        const summary = conversationSummary(conversation);
        return (
          <li key={conversation.id}>
            <Link
              href={`/characters/${characterId}/chat/${conversation.id}`}
              className="grid gap-1 rounded-lg border border-border bg-surface p-4 transition-colors hover:border-primary/50 hover:bg-surface-raised"
            >
              <span className="text-sm font-semibold text-foreground">
                {summary.count} message{summary.count === 1 ? "" : "s"}
              </span>
              <span className="text-xs text-muted">
                Started {new Date(conversation.startedAt).toLocaleDateString()}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
