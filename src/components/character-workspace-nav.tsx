"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

import { cn } from "@/lib/utils";

type IconName = "chat" | "memory" | "info" | "history";

function Icon({ name }: { name: IconName }) {
  const paths = {
    chat: (
      <>
        <path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H5l-1-4a7.5 7.5 0 1 1 16-3.5Z" />
        <path d="M8 11h8M8 14h5" />
      </>
    ),
    memory: (
      <>
        <path d="M9 3a3 3 0 0 0-3 3 3 3 0 0 0-2 5.5A3.5 3.5 0 0 0 7 17h2V3Z" />
        <path d="M15 3a3 3 0 0 1 3 3 3 3 0 0 1 2 5.5A3.5 3.5 0 0 1 17 17h-2V3Z" />
        <path d="M9 7h2m2 0h2M9 12h2m2 0h2M9 17h2m2 0h2M12 3v18" />
      </>
    ),
    info: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v5M12 8h.01" />
      </>
    ),
    history: (
      <>
        <path d="M3 12a9 9 0 1 0 2.6-6.4L3 8" />
        <path d="M3 3v5h5M12 7v5l3 2" />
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
      className="size-4"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

export function CharacterWorkspaceNav({
  characterId,
  conversationId,
}: {
  characterId: string;
  conversationId?: string;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Chat Style is a separate nested screen.
  if (pathname.endsWith("/style")) {
    return null;
  }

  // Extract the conversation ID from the chat URL.
  const pathSegments = pathname.split("/");
  const chatIndex = pathSegments.indexOf("chat");

  const conversationIdFromPath =
    chatIndex >= 0 ? pathSegments[chatIndex + 1] : undefined;

  // Prefer an explicitly supplied ID, then the URL path,
  // and finally the query parameter.
  const currentConversationId =
    conversationId ||
    conversationIdFromPath ||
    searchParams.get("conversationId");

  // Preserve the conversation ID when switching sections.
  const queryParams = new URLSearchParams(searchParams.toString());

  if (currentConversationId) {
    queryParams.set("conversationId", currentConversationId);
  } else {
    queryParams.delete("conversationId");
  }

  const query = queryParams.toString();
  const querySuffix = query ? `?${query}` : "";

  const basePath = `/characters/${characterId}`;

  const items: {
    label: string;
    href: string;
    icon: IconName;
    active: boolean;
  }[] = [
    {
      label: "Chat",
      href: currentConversationId
        ? `${basePath}/chat/${encodeURIComponent(currentConversationId)}`
        : `${basePath}/chat${querySuffix}`,
      icon: "chat",
      active: pathname.startsWith(`${basePath}/chat`),
    },
    {
      label: "Memory",
      href: `${basePath}/memory${querySuffix}`,
      icon: "memory",
      active: pathname === `${basePath}/memory`,
    },
    {
      label: "Info",
      href: `${basePath}/info${querySuffix}`,
      icon: "info",
      active: pathname === `${basePath}/info`,
    },
    {
      label: "History",
      href: `${basePath}/history${querySuffix}`,
      icon: "history",
      active: pathname === `${basePath}/history`,
    },
  ];

  return (
    <nav
      aria-label="Character navigation"
      className="relative z-20 shrink-0 border-b border-border/50 px-3 sm:px-6 lg:px-10"
    >
      <div className="mx-auto flex w-full max-w-5xl items-center gap-1 overflow-x-auto">
        {items.map((item) => (
          <Link
            key={item.label}
            href={item.href}
            aria-current={item.active ? "page" : undefined}
            className={cn(
              "relative flex min-h-11 shrink-0 items-center gap-2 border-b-2 px-3 text-xs font-semibold transition-colors sm:px-5 sm:text-sm",
              item.active
                ? "border-primary text-primary"
                : "border-transparent text-muted hover:border-border hover:text-foreground",
            )}
          >
            <Icon name={item.icon} />
            {item.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}