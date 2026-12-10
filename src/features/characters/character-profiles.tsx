
import Image from "next/image";
import Link from "next/link";

import { cn, getInitials } from "@/lib/utils";
import type { CharacterProfile } from "@/server/services/character-service";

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

export function CharacterProfileView({
  character,
  isOwner,
}: {
  character: CharacterProfile;
  isOwner: boolean;
}) {
  const chatHref = `/characters/${character.id}/chat`;

  return (
    <article className="mx-auto grid w-full max-w-5xl gap-8">
      {/* Character hero */}
      <section className="relative isolate overflow-hidden rounded-3xl border border-white/10 bg-surface shadow-2xl">
        <div
          aria-hidden="true"
          className={cn(
            "absolute inset-0 bg-linear-to-br opacity-80",
            gradientFor(character.id),
          )}
        />

        <div
          aria-hidden="true"
          className="absolute -right-24 -top-24 size-80 rounded-full bg-cyan-400/10 blur-[100px]"
        />

        <div className="relative grid md:grid-cols-[minmax(240px,0.8fr)_1.2fr]">
          {/* Portrait */}
          <div className="relative mx-auto w-full max-w-sm p-5 md:max-w-none md:p-7">
            <div className="relative aspect-[4/5] overflow-hidden rounded-2xl border border-white/15 bg-slate-950/50 shadow-[0_20px_70px_rgba(0,0,0,0.4)]">
              {character.avatarUrl ? (
                <Image
                  src={character.avatarUrl}
                  alt={character.name}
                  fill
                  sizes="(min-width: 768px) 360px, 90vw"
                  unoptimized
                  priority
                  className="object-cover"
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center bg-linear-to-br from-cyan-400/20 to-violet-500/20">
                  <span className="text-6xl font-semibold text-white">
                    {getInitials(character.name)}
                  </span>
                </div>
              )}

              <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-32 bg-linear-to-t from-slate-950/70 to-transparent"
              />

              {character.visibility === "private" ? (
                <span className="absolute left-3 top-3 rounded-full border border-white/15 bg-slate-950/70 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-xl">
                  Private character
                </span>
              ) : null}
            </div>
          </div>

          {/* Character information */}
          <div className="flex flex-col justify-center gap-5 px-6 pb-7 pt-2 md:px-8 md:py-10">
            <div className="grid gap-3">
              <span className="text-xs font-semibold uppercase tracking-[0.22em] text-cyan-300">
                Meet your next conversation
              </span>

              <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
                {character.name}
              </h1>

              <p className="max-w-lg text-base leading-relaxed text-muted sm:text-lg">
                {character.tagline}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted">
              <span>
                Created by{" "}
                {character.creatorId ? (
                  <Link
                    href={`/profile/${character.creatorId}`}
                    className="font-semibold text-foreground transition-colors hover:text-cyan-300"
                  >
                    {character.creatorName}
                  </Link>
                ) : (
                  <span className="font-semibold text-foreground">
                    {character.creatorName}
                  </span>
                )}
              </span>

              <span aria-hidden="true" className="text-white/30">
                ·
              </span>

              <span>
                {character.chatCount > 0
                  ? `${chatCountFormatter.format(character.chatCount)} chats`
                  : "Be the first to chat"}
              </span>
            </div>

            {character.categories.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {character.categories.map((category) => (
                  <Link
                    key={category.id}
                    href={`/home?category=${encodeURIComponent(category.id)}`}
                    className="inline-flex min-h-9 items-center rounded-full border border-white/10 bg-white/5 px-3.5 text-xs font-medium text-foreground/80 backdrop-blur transition-all hover:border-cyan-300/40 hover:bg-cyan-300/10 hover:text-cyan-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
                  >
                    {category.name}
                  </Link>
                ))}
              </div>
            ) : null}

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href={chatHref}
                className="group inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-linear-to-r from-cyan-300 via-blue-400 to-violet-400 px-6 text-sm font-semibold text-slate-950 shadow-[0_0_25px_rgba(56,189,248,0.15)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_0_35px_rgba(56,189,248,0.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 focus-visible:ring-offset-surface sm:flex-none"
              >
                Start chatting
                <span
                  aria-hidden="true"
                  className="transition-transform duration-200 group-hover:translate-x-1"
                >
                  →
                </span>
              </Link>

              {isOwner ? (
                <Link
                  href={`/characters/${character.id}/edit`}
                  className="inline-flex min-h-12 flex-1 items-center justify-center rounded-xl border border-white/15 bg-white/5 px-6 text-sm font-medium text-foreground backdrop-blur transition-colors hover:border-cyan-300/30 hover:bg-white/10 sm:flex-none"
                >
                  Edit character
                </Link>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      {/* About */}
      <section
        aria-labelledby="character-about-heading"
        className="grid gap-3 rounded-2xl border border-line bg-surface/70 p-5 sm:p-7"
      >
        <div className="flex items-center gap-3">
          <span className="size-1.5 rounded-full bg-cyan-300 shadow-[0_0_10px_rgba(103,232,249,0.8)]" />
          <h2
            id="character-about-heading"
            className="text-sm font-semibold uppercase tracking-wider text-foreground"
          >
            About this character
          </h2>
        </div>

        <p className="whitespace-pre-line text-sm leading-7 text-muted">
          {character.description}
        </p>
      </section>

      {/* Conversation starters */}
      {character.greetings.length > 0 ? (
        <section
          aria-labelledby="character-starters-heading"
          className="grid gap-4"
        >
          <div className="grid gap-1">
            <h2
              id="character-starters-heading"
              className="text-lg font-semibold tracking-tight text-foreground"
            >
              Start a conversation
            </h2>
            <p className="text-sm text-muted">
              Pick a conversation starter or begin with your own message.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {character.greetings.map((greeting) => (
              <Link
                key={greeting}
                href={`${chatHref}?prompt=${encodeURIComponent(greeting)}`}
                className="group rounded-2xl border border-line bg-surface p-4 text-sm leading-relaxed text-foreground transition-all duration-200 hover:-translate-y-0.5 hover:border-cyan-300/40 hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
              >
                <span className="mb-3 block text-lg text-cyan-300">“</span>
                {greeting}
                <span className="mt-3 block text-xs font-semibold text-cyan-300 opacity-0 transition-opacity group-hover:opacity-100">
                  Start this conversation →
                </span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </article>
  );
}
