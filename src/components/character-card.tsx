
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

function isSupabaseStorageImage(src?: string | null): boolean {
  if (!src || !process.env.NEXT_PUBLIC_SUPABASE_URL) {
    return false;
  }

  try {
    const imageUrl = new URL(src);
    const supabaseUrl = new URL(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
    );

    return (
      imageUrl.origin === supabaseUrl.origin &&
      imageUrl.pathname.startsWith("/storage/v1/object/")
    );
  } catch {
    return false;
  }
}

function ChatCount({ count }: { count: number }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-black/45 px-2.5 py-1.5 text-[10px] font-semibold text-white shadow-sm backdrop-blur-md sm:text-[11px]">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="size-3.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z" />
      </svg>
      {count > 0 ? count.toLocaleString("en") : "New"}
    </span>
  );
}

function CharacterImage({
  name,
  avatarUrl,
  failedSrc,
  onError,
  sizes,
}: {
  name: string;
  avatarUrl?: string | null;
  failedSrc: string | null;
  onError: () => void;
  sizes: string;
}) {
  const showImage = Boolean(avatarUrl) && failedSrc !== avatarUrl;

  return (
    <>
      {showImage ? (
        <Image
          src={avatarUrl!}
          alt={name}
          fill
          sizes={sizes}
          unoptimized={!isSupabaseStorageImage(avatarUrl)}
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          onError={onError}
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-primary/30 via-surface-raised to-accent/20">
          <span className="text-5xl font-bold text-foreground/70">
            {name.charAt(0).toUpperCase()}
          </span>
        </div>
      )}
    </>
  );
}

export function CharacterCard({
  id,
  name,
  tagline,
  avatarUrl,
  chatCount,
  layout = "grid",
}: CharacterCardProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const handleImageError = () => {
    setFailedSrc(avatarUrl ?? null);
  };

  if (layout === "row") {
    return (
      <Link
        href={`/characters/${id}`}
        className="group flex min-w-0 items-center gap-3 rounded-2xl border border-border/70 bg-surface p-3 transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:bg-surface-raised hover:shadow-lg hover:shadow-black/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:gap-5 sm:p-4"
      >
        <div className="relative size-[88px] shrink-0 overflow-hidden rounded-xl bg-surface-raised sm:size-[112px]">
          <CharacterImage
            name={name}
            avatarUrl={avatarUrl}
            failedSrc={failedSrc}
            onError={handleImageError}
            sizes="112px"
          />
        </div>

        <div className="min-w-0 flex-1 py-1">
          <h2 className="truncate text-base font-bold tracking-tight text-foreground transition-colors group-hover:text-primary sm:text-lg">
            {name}
          </h2>

          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted sm:text-sm">
            {tagline}
          </p>

          <div className="mt-2.5">
            <ChatCount count={chatCount} />
          </div>
        </div>

        <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-raised text-muted transition-all duration-300 group-hover:bg-primary group-hover:text-primary-foreground">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            className="size-4 transition-transform duration-300 group-hover:translate-x-0.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M5 12h14M12 5l7 7-7 7" />
          </svg>
        </div>
      </Link>
    );
  }

  return (
    <Link
      href={`/characters/${id}`}
      className="group relative block min-w-0 overflow-hidden rounded-2xl bg-surface shadow-sm ring-1 ring-border/60 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-black/10 hover:ring-primary/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <div className="relative aspect-[4/5] overflow-hidden bg-surface-raised">
        <CharacterImage
          name={name}
          avatarUrl={avatarUrl}
          failedSrc={failedSrc}
          onError={handleImageError}
          sizes="(min-width: 1280px) 250px, (min-width: 768px) 25vw, (min-width: 480px) 40vw, 70vw"
        />

        <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent via-45% to-black/75" />

        <div className="absolute right-2.5 top-2.5 sm:right-3 sm:top-3">
          <ChatCount count={chatCount} />
        </div>

        <div className="absolute inset-x-0 bottom-0 p-3 sm:p-4">
          <h2 className="line-clamp-1 text-base font-bold tracking-tight text-white drop-shadow-sm sm:text-xl">
            {name}
          </h2>

          <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-white/85 sm:mt-1.5 sm:text-sm">
            {tagline}
          </p>
        </div>
      </div>
    </Link>
  );
}
