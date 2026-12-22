
"use client";

import type { ReactNode, TouchEvent } from "react";
import { useCallback, useRef } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

type WorkspaceSection = "chat" | "memory" | "info" | "history";

const sections: WorkspaceSection[] = [
  "chat",
  "memory",
  "info",
  "history",
];

interface CharacterWorkspaceShellProps {
  characterId: string;
  children: ReactNode;
}

function getSection(pathname: string): WorkspaceSection {
  if (/\/memory$/.test(pathname)) return "memory";
  if (/\/info$/.test(pathname)) return "info";
  if (/\/history$/.test(pathname)) return "history";

  return "chat";
}

function getChatHref(pathname: string, characterId: string) {
  const escapedCharacterId = characterId.replace(
    /[.*+?^${}()|[\]\\]/g,
    "\\$&",
  );

  const conversationMatch = pathname.match(
    new RegExp(`/characters/${escapedCharacterId}/chat/([^/]+)`),
  );

  if (conversationMatch?.[1]) {
    let conversationId = conversationMatch[1];

    try {
      conversationId = decodeURIComponent(conversationId);
    } catch {
      // Keep the original segment if it is malformed.
    }

    return `/characters/${encodeURIComponent(characterId)}/chat/${encodeURIComponent(conversationId)}`;
  }

  return `/characters/${encodeURIComponent(characterId)}/chat`;
}

export function CharacterWorkspaceShell({
  characterId,
  children,
}: CharacterWorkspaceShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  const currentSection = getSection(pathname);
  const currentIndex = sections.indexOf(currentSection);

  const navigateToSection = useCallback(
    (section: WorkspaceSection) => {
      if (section === currentSection) return;

      const query = searchParams.toString();
      const querySuffix = query ? `?${query}` : "";

      const href =
        section === "chat"
          ? `${getChatHref(pathname, characterId)}${querySuffix}`
          : `/characters/${encodeURIComponent(characterId)}/${section}${querySuffix}`;

      router.replace(href, { scroll: false });
    },
    [characterId, currentSection, pathname, router, searchParams],
  );

  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    const target = event.target;

    if (
      target instanceof Element &&
      target.closest(
        "input, textarea, select, button, a, [contenteditable='true'], [data-no-swipe]",
      )
    ) {
      touchStartX.current = null;
      touchStartY.current = null;
      return;
    }

    const touch = event.touches[0];

    if (!touch) return;

    touchStartX.current = touch.clientX;
    touchStartY.current = touch.clientY;
  };

  const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null || touchStartY.current === null) {
      return;
    }

    const touch = event.changedTouches[0];

    if (!touch) return;

    const deltaX = touch.clientX - touchStartX.current;
    const deltaY = touch.clientY - touchStartY.current;

    touchStartX.current = null;
    touchStartY.current = null;

    if (
      Math.abs(deltaX) < 75 ||
      Math.abs(deltaX) < Math.abs(deltaY) * 1.25
    ) {
      return;
    }

    if (deltaX < 0 && currentIndex < sections.length - 1) {
      navigateToSection(sections[currentIndex + 1]);
    } else if (deltaX > 0 && currentIndex > 0) {
      navigateToSection(sections[currentIndex - 1]);
    }
  };

  const handleTouchCancel = () => {
    touchStartX.current = null;
    touchStartY.current = null;
  };

  return (
    <div
      className="flex min-h-0 flex-1 flex-col overflow-hidden"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchCancel}
    >
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {children}
      </div>
    </div>
  );
}
