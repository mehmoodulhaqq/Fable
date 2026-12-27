
"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

import { CharacterCard } from "@/components/character-card";
import { cn, getInitials } from "@/lib/utils";
import type {
  CharacterProfile,
  RelatedCharacter,
} from "@/server/services/character-service";

const heroGradients = [
  "from-cyan-500/30 via-blue-950 to-violet-500/30",
  "from-violet-500/30 via-slate-950 to-cyan-500/30",
  "from-blue-500/30 via-slate-950 to-fuchsia-500/20",
  "from-indigo-500/30 via-slate-950 to-cyan-500/20",
] as const;

const chatCountFormatter = new Intl.NumberFormat("en", {
  notation: "compact",
  maximumFractionDigits: 1,
});

function gradientFor(id: string): string {
  let hash = 0;

  for (const character of id) {
    hash = (hash + character.charCodeAt(0)) % heroGradients.length;
  }

  return heroGradients[hash];
}

function isSupabaseStorageImage(src?: string | null): boolean {
  if (!src || !process.env.NEXT_PUBLIC_SUPABASE_URL) {
    return false;
  }

  try {
    const imageUrl = new URL(src);
    const supabaseUrl = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL);

    return (
      imageUrl.origin === supabaseUrl.origin &&
      imageUrl.pathname.startsWith("/storage/v1/object/")
    );
  } catch {
    return false;
  }
}

export function CharacterProfileView({
  character,
  isOwner,
  relatedCharacters = [],
}: {
  character: CharacterProfile;
  isOwner: boolean;
  relatedCharacters?: RelatedCharacter[];
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const chatHref = `/characters/${character.id}/chat`;
  const showImage =
    Boolean(character.avatarUrl) && failedSrc !== character.avatarUrl;

  return (
    <article className="mx-auto grid w-full max-w-6xl gap-5 sm:gap-7">
      {/* Character header */}
      <section className="relative isolate overflow-hidden rounded-2xl border border-border/70 bg-surface shadow-xl shadow-black/5 sm:rounded-3xl">
        <div
          aria-hidden="true"
          className={cn(
            "absolute inset-0 bg-linear-to-br opacity-70",
            gradientFor(character.id),
          )}
        />

        <div
          aria-hidden="true"
          className="absolute -right-24 -top-24 size-72 rounded-full bg-cyan-400/10 blur-[100px]"
        />

        <div
          aria-hidden="true"
          className="absolute -bottom-32 left-1/3 size-72 rounded-full bg-violet-500/10 blur-[100px]"
        />

        <div className="relative grid grid-cols-[96px_minmax(0,1fr)] items-center gap-3 p-3 sm:grid-cols-[150px_minmax(0,1fr)] sm:gap-6 sm:p-5 md:grid-cols-[minmax(240px,0.8fr)_1.2fr] md:gap-8 md:p-7">
          {/* Portrait */}
          <div className="relative w-full md:mx-auto md:max-w-sm">
            <div className="relative aspect-[4/5] overflow-hidden rounded-xl border border-white/15 bg-slate-950/50 shadow-xl sm:rounded-2xl">
              {showImage ? (
                <Image
                  src={character.avatarUrl!}
                  alt={character.name}
                  fill
                  sizes="(min-width: 768px) 360px, 150px"
                  unoptimized={!isSupabaseStorageImage(character.avatarUrl)}
                  priority
                  onError={() => setFailedSrc(character.avatarUrl)}
                  className="object-cover"
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center bg-linear-to-br from-cyan-400/20 to-violet-500/20">
                  <span className="text-3xl font-semibold text-white sm:text-5xl">
                    {getInitials(character.name)}
                  </span>
                </div>
              )}

              <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-16 bg-linear-to-t from-slate-950/50 to-transparent"
              />
            </div>
          </div>

          {/* Character information */}
          <div className="flex min-w-0 flex-col justify-center gap-3 py-1 sm:gap-5 md:py-5">
            <div className="grid gap-1.5 sm:gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-primary sm:px-3 sm:text-[10px]">
                  <span className="size-1.5 rounded-full bg-primary" />
                  Character details
                </span>

                {character.visibility === "private" ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-black/20 px-2.5 py-1 text-[9px] font-semibold text-white/80 sm:text-[10px]">
                    Private
                  </span>
                ) : null}
              </div>

              <h1 className="break-words text-xl font-bold leading-tight tracking-tight text-foreground sm:text-3xl md:text-4xl lg:text-5xl">
                {character.name}
              </h1>

              <p className="line-clamp-3 text-xs leading-relaxed text-muted sm:text-sm sm:leading-6 md:text-base">
                {character.tagline}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[10px] text-muted sm:gap-x-4 sm:text-xs">
              <span>
                Created by{" "}
                <span className="font-semibold text-foreground">
                  {character.creatorName}
                </span>
              </span>

              <span aria-hidden="true" className="text-white/30">
                ·
              </span>

              <span>
                {character.chatCount > 0
                  ? `${chatCountFormatter.format(character.chatCount)} chats`
                  : "No chats yet"}
              </span>
            </div>

            {character.categories.length > 0 ? (
              <div className="hidden flex-wrap gap-2 sm:flex">
                {character.categories.map((category) => (
                  <Link
                    key={category.id}
                    href={`/home?category=${encodeURIComponent(category.id)}`}
                    className="inline-flex min-h-8 items-center rounded-full border border-white/10 bg-white/5 px-3 text-[11px] font-medium text-foreground/80 transition-colors hover:border-primary/40 hover:bg-primary/10 hover:text-primary"
                  >
                    {category.name}
                  </Link>
                ))}
              </div>
            ) : null}

            <div className="flex flex-wrap gap-2 pt-0.5 sm:gap-3 sm:pt-1">
              <Link
                href={chatHref}
                className="group inline-flex min-h-9 items-center justify-center gap-2 rounded-lg bg-primary px-3.5 text-xs font-semibold text-primary-contrast shadow-md shadow-primary/15 transition-all hover:-translate-y-0.5 hover:shadow-lg sm:min-h-11 sm:rounded-xl sm:px-5 sm:text-sm"
              >
                Start chatting
                <span
                  aria-hidden="true"
                  className="transition-transform group-hover:translate-x-1"
                >
                  →
                </span>
              </Link>

              {isOwner ? (
                <Link
                  href={`/characters/${character.id}/edit`}
                  className="inline-flex min-h-9 items-center justify-center rounded-lg border border-border bg-background/50 px-3.5 text-xs font-semibold text-foreground transition-colors hover:border-primary/40 hover:bg-surface-raised sm:min-h-11 sm:rounded-xl sm:px-5 sm:text-sm"
                >
                  Edit character
                </Link>
              ) : null}
            </div>
          </div>
        </div>

        {/* Mobile categories */}
        {character.categories.length > 0 ? (
          <div className="relative flex flex-wrap gap-1.5 border-t border-white/10 px-3 py-2.5 sm:hidden">
            {character.categories.map((category) => (
              <Link
                key={category.id}
                href={`/home?category=${encodeURIComponent(category.id)}`}
                className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] font-medium text-foreground/80"
              >
                {category.name}
              </Link>
            ))}
          </div>
        ) : null}
      </section>

      {/* About */}
      {character.description ? (
        <section
          aria-labelledby="character-about-heading"
          className="rounded-2xl border border-border/70 bg-surface/70 p-4 sm:p-6"
        >
          <div className="mb-3 flex items-center gap-2.5 sm:mb-4">
            <span className="size-1.5 rounded-full bg-primary shadow-[0_0_10px_rgba(103,232,249,0.6)]" />
            <h2
              id="character-about-heading"
              className="text-xs font-bold uppercase tracking-wider text-foreground sm:text-sm"
            >
              About this character
            </h2>
          </div>

          <p className="whitespace-pre-line text-[13px] leading-6 text-muted sm:text-sm sm:leading-7">
            {character.description}
          </p>
        </section>
      ) : null}

      {/* Related characters */}
      {relatedCharacters.length > 0 ? (
        <section
          aria-labelledby="related-characters-heading"
          className="grid gap-4 sm:gap-6"
        >
          <div className="flex items-end justify-between gap-3 border-b border-border/70 pb-3 sm:pb-4">
            <div>
              <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-primary sm:mb-2 sm:text-xs">
                Keep exploring
              </p>

              <h2
                id="related-characters-heading"
                className="text-lg font-bold tracking-tight text-foreground sm:text-2xl"
              >
                More characters like this
              </h2>

              <p className="mt-1 text-xs text-muted sm:text-sm">
                Discover other characters from the same categories.
              </p>
            </div>

            <span className="shrink-0 rounded-full border border-border bg-surface px-3 py-1.5 text-[10px] font-semibold text-muted sm:text-xs">
              {relatedCharacters.length} characters
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
            {relatedCharacters.map((relatedCharacter) => (
              <CharacterCard
                key={relatedCharacter.id}
                id={relatedCharacter.id}
                name={relatedCharacter.name}
                tagline={relatedCharacter.tagline}
                avatarUrl={relatedCharacter.avatarUrl}
                chatCount={relatedCharacter.chatCount}
                creatorName={relatedCharacter.creatorName}
              />
            ))}
          </div>
        </section>
      ) : null}
    </article>
  );
}
