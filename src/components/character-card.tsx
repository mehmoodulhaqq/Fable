"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

export interface CharacterCardProps {
  id: string;
  name: string;
  tagline: string;
  avatarUrl?: string | null;
  chatCount: number;
  creatorName: string;
  layout?: "grid" | "row";
}

function ChatCount({ count }: { count: number }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-line bg-background/50 px-2 py-0.5 text-sm font-medium text-muted">
      <svg
        width="12"
        height="12"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="11" cy="11" r="6" />
        <path d="m20 20-4.2-4.2" />
      </svg>
      {count > 0 ? count.toLocaleString("en") : "New"}
    </span>
  );
}

export function CharacterCard({
  id,
  name,
  tagline,
  avatarUrl,
  chatCount,
  creatorName,
  layout = "grid",
}: CharacterCardProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(avatarUrl) && failedSrc !== avatarUrl;

  if (layout === "row") {
    return (
      <Link
        href={`/characters/${id}`}
        className="group flex min-w-0 items-center gap-3 rounded-xl border border-border bg-surface p-3 transition-colors hover:border-primary/40 hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <div className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-surface-raised">
          {showImage ? (
            <Image
              src={avatarUrl!}
              alt=""
              fill
              sizes="48px"
              unoptimized
              className="object-cover"
              onError={() => setFailedSrc(avatarUrl ?? null)}
            />
          ) : (
            <span
              aria-hidden="true"
              className="absolute inset-0 flex items-center justify-center text-sm font-semibold text-accent"
            >
              {name.charAt(0)}
            </span>
          )}
        </div>

        <div className="grid min-w-0 flex-1 gap-1">
          <div className="flex min-w-0 items-center justify-between gap-2">
            <h2 className="truncate text-sm font-semibold text-foreground">
              {name}
            </h2>
            <ChatCount count={chatCount} />
          </div>
          <p className="line-clamp-1 text-sm leading-relaxed text-muted">
            {tagline}
          </p>
          <p className="truncate text-sm font-medium text-muted">
            {creatorName || "Fable"}
          </p>
        </div>
      </Link>
    );
  }

  return (
    <Link
      href={`/characters/${id}`}
      className="group min-w-0 overflow-hidden rounded-xl border border-border bg-surface transition-colors hover:border-primary/40 hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <div className="relative aspect-square overflow-hidden bg-surface-raised">
        {showImage ? (
          <Image
            src={avatarUrl!}
            alt={name}
            fill
            sizes="(min-width: 1024px) 240px, (min-width: 640px) 30vw, 45vw"
            unoptimized
            className="object-cover"
            onError={() => setFailedSrc(avatarUrl ?? null)}
          />
        ) : (
          <span
            aria-hidden="true"
            className="absolute inset-0 flex items-center justify-center text-3xl font-semibold text-accent"
          >
            {name.charAt(0)}
          </span>
        )}
        <span className="absolute right-1.5 top-1.5 rounded-full bg-background/80 px-1.5 py-0.5 backdrop-blur">
          <ChatCount count={chatCount} />
        </span>
      </div>

      <div className="grid gap-1 p-2.5 sm:p-3">
        <h2 className="truncate text-sm font-semibold text-foreground">
          {name}
        </h2>
        <p className="line-clamp-2 text-sm leading-relaxed text-muted">
          {tagline}
        </p>
        <p className="truncate text-sm font-medium text-muted">
          {creatorName || "Fable"}
        </p>
      </div>
    </Link>
  );
}