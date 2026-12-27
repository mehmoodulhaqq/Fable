
"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { Avatar } from "@/components/avatar";
import {
  listHiddenCharacterIds,
  saveHiddenCharacterIds,
} from "@/lib/guest-chat";

interface ChatItem {
  characterId: string;
  characterName: string;
  avatarUrl: string | null;
  latestMessage: string | null;
  conversationCount: number;
}

interface ChatsListClientProps {
  chats: ChatItem[];
}

const LONG_PRESS_DURATION = 550;
const HIDDEN_CHARACTERS_SCOPE = "authenticated";

export function ChatsListClient({ chats }: ChatsListClientProps) {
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
    saveHiddenCharacterIds(HIDDEN_CHARACTERS_SCOPE, next);

    setOpenMenuId(null);
    suppressNextClick.current = false;
  }

  useEffect(() => {
    setHiddenCharacterIds(
      listHiddenCharacterIds(HIDDEN_CHARACTERS_SCOPE),
    );
  }, []);

  useEffect(() => {
    return () => clearPressTimer();
  }, []);

  if (hiddenCharacterIds === null) {
    return (
      <section
        role="status"
        className="flex justify-center p-8 text-sm text-muted"
      >
        Loading chats…
      </section>
    );
  }

  const visibleChats = chats.filter(
    (chat) => !hiddenCharacterIds.includes(chat.characterId),
  );

  return (
    <ul className="divide-y divide-border/70 overflow-hidden rounded-2xl border border-border bg-surface">
      {visibleChats.map((chat) => (
        <li
          key={chat.characterId}
          className="relative"
          onTouchStart={() => handleTouchStart(chat.characterId)}
          onTouchEnd={handleTouchEnd}
          onTouchMove={handleTouchEnd}
          onTouchCancel={handleTouchEnd}
          onContextMenu={(event) => {
            event.preventDefault();
            clearPressTimer();
            setOpenMenuId(chat.characterId);
          }}
        >
          <Link
            href={`/characters/${encodeURIComponent(chat.characterId)}/chat`}
            onClick={(event) => {
              if (suppressNextClick.current) {
                event.preventDefault();
                suppressNextClick.current = false;
              }

              setOpenMenuId(null);
            }}
            className="group flex items-center gap-3 px-4 py-4 transition-colors hover:bg-surface-raised sm:gap-4 sm:px-5 sm:py-5"
          >
            <div className="relative shrink-0">
              <Avatar
                src={chat.avatarUrl}
                alt={chat.characterName}
                size="lg"
              />

              <span className="absolute bottom-0 right-0 size-3 rounded-full border-2 border-surface bg-emerald-500" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                <h3 className="truncate text-sm font-semibold text-foreground transition-colors group-hover:text-primary sm:text-base">
                  {chat.characterName}
                </h3>

                <span className="shrink-0 rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-medium text-primary">
                  {chat.conversationCount}{" "}
                  {chat.conversationCount === 1
                    ? "conversation"
                    : "conversations"}
                </span>
              </div>

              <p className="line-clamp-1 text-xs leading-5 text-muted sm:text-sm">
                {chat.latestMessage?.replace(/\s+/g, " ").trim() ||
                  "Start a new conversation"}
              </p>
            </div>

            <div className="flex size-9 shrink-0 items-center justify-center rounded-full text-muted transition-all group-hover:bg-primary/10 group-hover:text-primary">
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
            </div>
          </Link>

          <button
            type="button"
            aria-label={`Options for ${chat.characterName}`}
            aria-expanded={openMenuId === chat.characterId}
            onClick={() => {
              suppressNextClick.current = false;
              setOpenMenuId((current) =>
                current === chat.characterId ? null : chat.characterId,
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

          {openMenuId === chat.characterId && (
            <div className="absolute right-3 top-12 z-20 w-48 rounded-xl border border-border bg-surface p-1 shadow-lg">
              <button
                type="button"
                onClick={() => removeFromChats(chat.characterId)}
                className="flex w-full items-center rounded-lg px-3 py-2.5 text-left text-sm text-destructive transition-colors hover:bg-surface-raised"
              >
                Remove from Chats
              </button>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
