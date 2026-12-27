
"use client";

import Link from "next/link";
import {
  usePathname,
  useRouter,
  useSearchParams,
} from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { Avatar } from "@/components/avatar";
import { cn } from "@/lib/utils";

type IconName = "back" | "more" | "plus" | "trash" | "settings";

function Icon({
  name,
  className,
}: {
  name: IconName;
  className?: string;
}) {
  const paths = {
    back: <path d="m15 18-6-6 6-6M9 12h12" />,
    more: (
      <>
        <circle cx="5" cy="12" r="1" />
        <circle cx="12" cy="12" r="1" />
        <circle cx="19" cy="12" r="1" />
      </>
    ),
    plus: <path d="M12 5v14M5 12h14" />,
    trash: (
      <path d="M4 7h16M10 11v6M14 11v6M5 7l1 14h12l1-14M9 7V4h6v3" />
    ),
    settings: (
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.6a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.6-1.4-2.4 1.4-1.1a7 7 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.6a8 8 0 0 1 1.7-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.6 1.4 2.4-1.4 1.1a7 7 0 0 1 0 2Z" />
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

interface CharacterWorkspaceHeaderProps {
  characterId: string;
  characterName: string;
  characterAvatarUrl?: string | null;
  characterTagline?: string | null;
}

export function CharacterWorkspaceHeader({
  characterId,
  characterName,
  characterAvatarUrl,
  characterTagline,
}: CharacterWorkspaceHeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const menuRef = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const isStylePage = pathname.endsWith("/style");

  const pathConversationMatch = pathname.match(/\/chat\/([^/]+)$/);

  const conversationId =
    pathConversationMatch?.[1] ??
    searchParams.get("conversationId");

  const styleQuery = conversationId
    ? `?conversationId=${encodeURIComponent(conversationId)}`
    : "";

  const styleHref = `/characters/${encodeURIComponent(characterId)}/style${styleQuery}`;

  useEffect(() => {
    if (!menuOpen) return;

    function handlePointerDown(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !menuRef.current?.contains(event.target)
      ) {
        setMenuOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [menuOpen]);

  function dispatchChatAction(action: "new" | "delete") {
    window.dispatchEvent(
      new CustomEvent(
        action === "new" ? "fable:chat:new" : "fable:chat:delete",
      ),
    );

    setMenuOpen(false);
  }

  function handleExitWorkspace() {
    setMenuOpen(false);
    router.replace("/chats", { scroll: false });
  }

  if (isStylePage) {
    return null;
  }

  return (
    <div className="sticky top-0 z-50 flex h-[68px] min-h-[68px] shrink-0 items-center gap-3 border-b border-border/50 bg-background px-4 py-2.5 sm:px-6">
      <button
        type="button"
        onClick={handleExitWorkspace}
        aria-label="Return to chats"
        title="Return to chats"
        className="flex size-10 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-surface hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <Icon name="back" />
      </button>

      <Avatar src={characterAvatarUrl} alt="" size="md" />

      <div className="min-w-0 flex-1">
        <h1 className="truncate text-sm font-semibold text-foreground sm:text-base">
          {characterName}
        </h1>

        {characterTagline && (
          <p className="mt-0.5 truncate text-xs text-muted-foreground sm:text-sm">
            {characterTagline}
          </p>
        )}
      </div>

      <div className="relative shrink-0" ref={menuRef}>
        <button
          type="button"
          onClick={() => setMenuOpen((current) => !current)}
          aria-label="More chat options"
          aria-expanded={menuOpen}
          className={cn(
            "flex size-10 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-surface hover:text-foreground",
            menuOpen && "bg-surface text-foreground",
          )}
        >
          <Icon name="more" />
        </button>

        {menuOpen && (
          <div className="absolute right-0 top-12 z-[60] w-56 rounded-2xl border border-border/70 bg-surface/95 p-1.5 shadow-2xl shadow-black/20 backdrop-blur-2xl">
            <Link
              href={styleHref}
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-foreground transition-colors hover:bg-surface-raised"
            >
              <Icon name="settings" className="size-4" />
              Chat style
            </Link>

            <button
              type="button"
              onClick={() => dispatchChatAction("new")}
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm text-foreground transition-colors hover:bg-surface-raised"
            >
              <Icon name="plus" className="size-4" />
              New chat
            </button>

            <div className="my-1 border-t border-border/70" />

            <button
              type="button"
              onClick={() => dispatchChatAction("delete")}
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm text-danger transition-colors hover:bg-danger/10"
            >
              <Icon name="trash" className="size-4" />
              Delete conversation
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
