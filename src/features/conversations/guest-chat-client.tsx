
"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { Avatar } from "@/components/avatar";
import { EmptyState } from "@/components/feedback-states";
import { ChatWorkspace } from "@/features/conversations/chat-workspace";
import {
  createGuestConversation,
  ensureGuestCookie,
  getGuestConversation,
  getOrCreateSessionId,
  listGuestConversations,
  listHiddenCharacterIds,
  saveHiddenCharacterIds,
  type GuestConversation,
} from "@/lib/guest-chat";

const LONG_PRESS_DURATION = 550;

/** Ensures a guest session, creates an empty conversation, then opens it. */
export function GuestChatStart({
  characterId,
  prompt = "",
}: {
  characterId: string;
  prompt?: string;
}) {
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

        const cookieReady = await ensureGuestCookie(sessionId);

        if (!cookieReady) {
          throw new Error("Could not verify the guest session.");
        }

        const conversation = createGuestConversation(
          sessionId,
          characterId,
        );

        if (!cancelled) {
          const query = prompt.trim()
            ? `?prompt=${encodeURIComponent(prompt.slice(0, 4000))}`
            : "";

          window.location.replace(
            `/characters/${characterId}/chat/${conversation.id}${query}`,
          );
        }
      } catch {
        if (!cancelled) {
          setError(
            "Could not start a guest conversation. Please try again.",
          );
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [characterId, prompt]);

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
  characterAvatarUrl,
  characterTagline,
  starters = [],
  initialDraft = "",
}: {
  characterId: string;
  conversationId: string;
  characterName?: string;
  characterAvatarUrl?: string | null;
  characterTagline?: string | null;
  starters?: string[];
  initialDraft?: string;
}) {
  const [sessionId, setSessionId] = useState("");
  const [conversation, setConversation] =
    useState<GuestConversation | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const id = getOrCreateSessionId();

    void ensureGuestCookie(id).finally(() => {
      if (cancelled) {
        return;
      }

      setSessionId(id);
      setConversation(getGuestConversation(id, conversationId));
      setReady(true);
    });

    return () => {
      cancelled = true;
    };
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
      key={conversation.id}
      conversation={conversation}
      characterId={characterId}
      characterName={characterName}
      characterAvatarUrl={characterAvatarUrl}
      characterTagline={characterTagline}
      starters={starters}
      initialDraft={initialDraft}
      mode="guest"
      sessionId={sessionId}
    />
  );
}

function conversationSummary(conv: GuestConversation) {
  const last = conv.messages[conv.messages.length - 1];

  return {
    count: conv.messages.length,
    preview: last
      ? last.content.replace(/\s+/g, " ").trim().slice(0, 80)
      : "",
  };
}

/** Chats list for guests, grouped by character. */
export function GuestChatsList({
  characterNames,
  characterAvatarUrls = {},
}: {
  characterNames: Record<string, string>;
  characterAvatarUrls?: Record<string, string | null>;
}) {
  const [conversations, setConversations] =
    useState<GuestConversation[] | null>(null);
  const [hiddenCharacterIds, setHiddenCharacterIds] =
    useState<string[] | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const suppressNextClick = useRef(false);

  function clearPressTimer() {
    if (pressTimer.current) {
      clearTimeout(pressTimer.current);
      pressTimer.current = null;
    }
  }

  function handleTouchStart(characterId: string) {
    clearPressTimer();
    suppressNextClick.current = false;

    pressTimer.current = setTimeout(() => {
      suppressNextClick.current = true;
      setOpenMenuId(characterId);
    }, LONG_PRESS_DURATION);
  }

  function handleTouchEnd() {
    clearPressTimer();
  }

  function removeFromChats(characterId: string) {
    if (hiddenCharacterIds === null) {
      return;
    }

    const next = hiddenCharacterIds.includes(characterId)
      ? hiddenCharacterIds
      : [...hiddenCharacterIds, characterId];

    setHiddenCharacterIds(next);

    const sessionId = getOrCreateSessionId();
    saveHiddenCharacterIds(`guest.${sessionId}`, next);

    setOpenMenuId(null);
    suppressNextClick.current = false;
  }

  useEffect(() => {
    let cancelled = false;
    const sessionId = getOrCreateSessionId();

    void ensureGuestCookie(sessionId).then(() => {
      if (!cancelled) {
        setConversations(listGuestConversations(sessionId));
        setHiddenCharacterIds(
          listHiddenCharacterIds(`guest.${sessionId}`),
        );
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    return () => clearPressTimer();
  }, []);

  if (conversations === null || hiddenCharacterIds === null) {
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

  const conversationsByCharacter = new Map<
    string,
    GuestConversation[]
  >();

  for (const conversation of conversations) {
    const existing =
      conversationsByCharacter.get(conversation.characterId) ?? [];

    existing.push(conversation);
    conversationsByCharacter.set(conversation.characterId, existing);
  }

  const characterGroups = Array.from(
    conversationsByCharacter.entries(),
  )
    .filter(([characterId]) => !hiddenCharacterIds.includes(characterId))
    .map(([characterId, characterConversations]) => ({
      characterId,
      conversations: characterConversations,
      latestConversation: characterConversations[0],
      conversationCount: characterConversations.length,
      totalMessages: characterConversations.reduce(
        (total, conversation) => total + conversation.messages.length,
        0,
      ),
    }));

  if (characterGroups.length === 0) {
    return (
      <EmptyState
        title="No chats to show"
        description="Your conversations are still saved. Characters you've removed will remain hidden from this list."
      />
    );
  }

  return (
    <ul className="mx-auto grid w-full max-w-3xl gap-2.5">
      {characterGroups.map((group) => {
        const summary = conversationSummary(group.latestConversation);

        return (
          <li
            key={group.characterId}
            className="relative"
            onTouchStart={() => handleTouchStart(group.characterId)}
            onTouchEnd={handleTouchEnd}
            onTouchMove={handleTouchEnd}
            onTouchCancel={handleTouchEnd}
            onContextMenu={(event) => {
              event.preventDefault();
              clearPressTimer();
              setOpenMenuId(group.characterId);
            }}
          >
            <Link
              href={`/characters/${group.characterId}/history`}
              onClick={(event) => {
                if (suppressNextClick.current) {
                  event.preventDefault();
                  suppressNextClick.current = false;
                }

                setOpenMenuId(null);
              }}
              className="group flex items-center gap-3 rounded-2xl border border-border bg-surface p-4 pr-14 transition-all hover:border-primary/50 hover:bg-surface-raised sm:gap-4 sm:p-5 sm:pr-14"
            >
              <Avatar
                src={characterAvatarUrls[group.characterId]}
                alt={characterNames[group.characterId] ?? "A character"}
                size="lg"
              />

              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center justify-between gap-2">
                  <span className="truncate text-sm font-semibold text-foreground transition-colors group-hover:text-primary">
                    {characterNames[group.characterId] ?? "A character"}
                  </span>

                  <span className="shrink-0 rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-medium text-primary">
                    {group.conversationCount}{" "}
                    {group.conversationCount === 1
                      ? "conversation"
                      : "conversations"}
                  </span>
                </span>

                <span className="mt-1 block line-clamp-1 text-xs text-muted">
                  {summary.preview || "No messages yet"}
                </span>
              </span>

              <span className="flex size-9 shrink-0 items-center justify-center rounded-full text-muted transition-all group-hover:bg-primary/10 group-hover:text-primary">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  className="size-5"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="m9 18 6-6-6-6" />
                </svg>
              </span>
            </Link>

            <button
              type="button"
              aria-label={`Options for ${characterNames[group.characterId] ?? "character"}`}
              aria-expanded={openMenuId === group.characterId}
              onClick={() => {
                suppressNextClick.current = false;
                setOpenMenuId((current) =>
                  current === group.characterId ? null : group.characterId,
                );
              }}
              className="absolute right-3 top-3 z-10 flex size-8 items-center justify-center rounded-full bg-surface text-muted shadow-sm transition-colors hover:bg-surface-raised hover:text-foreground"
            >
              <svg
                viewBox="0 0 24 24"
                fill="currentColor"
                className="size-5"
                aria-hidden="true"
              >
                <circle cx="5" cy="12" r="1.7" />
                <circle cx="12" cy="12" r="1.7" />
                <circle cx="19" cy="12" r="1.7" />
              </svg>
            </button>

            {openMenuId === group.characterId && (
              <div className="absolute right-3 top-12 z-20 w-48 rounded-xl border border-border bg-surface p-1 shadow-lg">
                <button
                  type="button"
                  onClick={() => removeFromChats(group.characterId)}
                  className="flex w-full items-center rounded-lg px-3 py-2.5 text-left text-sm text-destructive transition-colors hover:bg-surface-raised"
                >
                  Remove from Chats
                </button>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Per-character history list for guests. */
export function GuestHistoryList({
  characterId,
}: {
  characterId: string;
}) {
  const [conversations, setConversations] =
    useState<GuestConversation[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    const sessionId = getOrCreateSessionId();

    void ensureGuestCookie(sessionId).then(() => {
      if (cancelled) {
        return;
      }

      setConversations(
        listGuestConversations(sessionId).filter(
          (conversation) => conversation.characterId === characterId,
        ),
      );
    });

    return () => {
      cancelled = true;
    };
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
                Started{" "}
                {new Date(conversation.startedAt).toLocaleDateString()}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
