"use client";

import Image from "next/image";
import Link from "next/link";

export interface CharacterCardProps {
  id: string;
  name: string;
  tagline: string;
  avatarUrl?: string | null;
  chatCount: number;
  creatorName: string;
  layout?: "grid" | "row";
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
  if (layout === "row") {
    return (
      <Link
        href={`/characters/${id}`}
        className="group flex items-center gap-3 rounded-lg border border-border bg-surface p-3 transition-colors hover:border-primary/30 hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <div className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-linear-to-br">
          {avatarUrl ? (
            <Image
              src={avatarUrl}
              alt=""
              fill
              sizes="48px"
              unoptimized
              className="object-cover"
            />
          ) : (
            <span
              aria-hidden="true"
              className="absolute inset-0 flex items-center justify-center text-sm font-semibold text-primary/90"
            >
              {name.charAt(0)}
            </span>
          )}
        </div>

        <div className="grid min-w-0 flex-1 gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-sm font-medium text-foreground">
              {name}
            </span>
            <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-medium text-primary">
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="6" />
                <path d="m20 20-4.2-4.2" />
              </svg>
              {chatCount > 0 ? `${chatCount}` : "New"}
            </span>
          </div>
          <p className="line-clamp-2 text-[0.75rem] leading-relaxed text-muted">
            {tagline}
          </p>
          <p className="text-[0.65rem] font-medium text-muted/60">
            by {creatorName}
          </p>
        </div>
      </Link>
    );
  }

  return (
    <Link
      href={`/characters/${id}`}
      className="group overflow-hidden rounded-lg border border-border bg-surface transition-colors hover:border-primary/30 hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <div
        className="relative aspect-[4/5] overflow-hidden bg-[var(--primary)]"
      >
        <span
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.12),transparent_55%)]"
        />
        {avatarUrl ? (
          <Image
            src={avatarUrl}
            alt={name}
            fill
            sizes="(min-width: 640px) 280px, 45vw"
            unoptimized
            className="object-cover transition-transform duration-300 hover:scale-105 motion-safe"
          />
        ) : (
          <span
            aria-hidden="true"
            className="absolute inset-0 flex items-center justify-center text-5xl font-semibold text-primary/90 drop-shadow-sm"
          >
            {name.charAt(0)}
          </span>
        )}
        <span className="absolute inset-x-0 bottom-0 h-[40%] bg-surface to-transparent" />
        <span
          className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-background/70 px-2 py-1 text-[0.6rem] font-medium text-primary backdrop-blur"
        >
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="6" />
            <path d="m20 20-4.2-4.2" />
          </svg>
          {chatCount > 0 ? `${chatCount}` : "New"}
        </span>
      </div>

      <div className="p-4">
        <h3 className="truncate line-clamp-2 text-sm font-semibold text-foreground">
          {name}
        </h3>
        <p className="line-clamp-2 min-h-8 text-[0.75rem] leading-relaxed text-muted">
          {tagline}
        </p>
        <p className="text-[0.65rem] font-medium text-muted/60">
          by {creatorName}
        </p>
      </div>
    </Link>
  );
}