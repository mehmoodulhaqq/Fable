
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
  const conversationMatch = pathname.match(
    new RegExp(
      `/characters/${characterId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}/chat/([^/]+)`,
    ),
  );

  if (conversationMatch?.[1]) {
    return `/characters/${characterId}/chat/${conversationMatch[1]}`;
  }

  return `/characters/${characterId}/chat`;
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

      let href: string;

      if (section === "chat") {
        href = getChatHref(pathname, characterId);
      } else {
        href = `/characters/${characterId}/${section}${querySuffix}`;
      }

      router.push(href);
    },
    [characterId, currentSection, pathname, router, searchParams],
  );

  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;

    if (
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

    // Ignore vertical scrolling and small accidental movements.
    if (Math.abs(deltaX) < 75 || Math.abs(deltaX) < Math.abs(deltaY) * 1.25) {
      return;
    }

    if (deltaX < 0 && currentIndex < sections.length - 1) {
      navigateToSection(sections[currentIndex + 1]);
    } else if (deltaX > 0 && currentIndex > 0) {
      navigateToSection(sections[currentIndex - 1]);
    }
  };

  return (
    <div
      className="flex min-h-0 flex-1 flex-col overflow-hidden"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div
        key={pathname}
        className="workspace-section-enter flex min-h-0 flex-1 flex-col overflow-hidden"
      >
        {children}
      </div>

      <style jsx>{`
        .workspace-section-enter {
          animation: workspace-enter 220ms ease-out;
        }

        @keyframes workspace-enter {
          from {
            opacity: 0.65;
            transform: translateX(10px);
          }

          to {
            opacity: 1;
            transform: translateX(0);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .workspace-section-enter {
            animation: none;
          }
        }
      `}</style>
    </div>
  );
}
