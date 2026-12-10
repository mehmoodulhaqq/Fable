import Image from "next/image";
import Link from "next/link";
import { cn, getInitials } from "@/lib/utils";
import type { CharacterProfile } from "@/server/services/character-service";

const heroGradients = [
  "from-primary/40 via-surface to-accent/25",
  "from-accent/30 via-surface to-primary/30",
  "from-surface-raised via-surface to-accent/35",
  "from-primary/25 via-surface-raised to-line",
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
    <article className="grid gap-6">
      <div className="overflow-hidden rounded-3xl border border-line bg-surface">
        <div
          className={cn(
            "relative aspect-square overflow-hidden bg-linear-to-br",
            gradientFor(character.id),
          )}
        >
          {character.avatarUrl ? (
            <Image
              src={character.avatarUrl}
              alt={character.name}
              fill
              sizes="(min-width: 640px) 384px, 100vw"
              unoptimized
              priority
              className="object-cover"
            />
          ) : (
            <span
              aria-hidden="true"
              className="absolute inset-0 flex items-center justify-center text-5xl font-semibold text-accent/90"
            >
              {getInitials(character.name)}
            </span>
          )}
          <span
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-24 bg-linear-to-t from-surface to-transparent"
          />
          {character.visibility === "private" ? (
            <span className="absolute left-3 top-3 rounded-full bg-background/75 px-2.5 py-1 text-sm font-semibold text-foreground backdrop-blur">
              Private
            </span>
          ) : null}
        </div>

        <div className="grid gap-3 p-4">
          <div className="grid gap-1">
            <h1 className="text-2xl font-semibold tracking-tight">
              {character.name}
            </h1>
            <p className="text-sm leading-relaxed text-muted">
              {character.tagline}
            </p>
          </div>

          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
            <span>
              By{" "}
              {character.creatorId ? (
                <Link
                  href={`/profile/${character.creatorId}`}
                  className="font-medium text-accent hover:underline"
                >
                  {character.creatorName}
                </Link>
              ) : (
                <span className="font-medium text-foreground">
                  {character.creatorName}
                </span>
              )}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {character.chatCount > 0
                ? `${chatCountFormatter.format(character.chatCount)} chats`
                : "No chats yet"}
            </span>
          </p>

          {character.categories.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {character.categories.map((category) => (
                <Link
                  key={category.id}
                  href={`/home?category=${encodeURIComponent(category.id)}`}
                  className="inline-flex min-h-9 items-center rounded-full border border-line bg-background/40 px-3 text-sm font-medium text-muted transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  {category.name}
                </Link>
              ))}
            </div>
          ) : null}

          <div className="flex flex-wrap gap-2 pt-1">
            <Link
              href={chatHref}
              className="inline-flex min-h-11 flex-1 items-center justify-center rounded-full bg-primary px-5 text-sm font-medium text-primary-contrast transition-colors hover:bg-primary/90 sm:flex-none"
            >
              Chat
            </Link>
            {isOwner ? (
              <Link
                href={`/characters/${character.id}/edit`}
                className="inline-flex min-h-11 flex-1 items-center justify-center rounded-full border border-line bg-surface px-5 text-sm font-medium text-foreground transition-colors hover:bg-surface-raised sm:flex-none"
              >
                Edit
              </Link>
            ) : null}
          </div>
        </div>
      </div>

      <section aria-labelledby="character-about-heading" className="grid gap-2">
        <h2
          id="character-about-heading"
          className="text-sm font-semibold text-foreground"
        >
          About
        </h2>
        <p className="whitespace-pre-line text-sm leading-relaxed text-muted">
          {character.description}
        </p>
      </section>

      {character.greetings.length > 0 ? (
        <section aria-labelledby="character-starters-heading" className="grid gap-2">
          <h2
            id="character-starters-heading"
            className="text-sm font-semibold text-foreground"
          >
            Chat starters
          </h2>
          <div className="grid gap-2">
            {character.greetings.map((greeting) => (
              <Link
                key={greeting}
                href={`${chatHref}?prompt=${encodeURIComponent(greeting)}`}
                className="rounded-2xl border border-line bg-surface p-3.5 text-sm leading-relaxed text-foreground transition-colors hover:border-primary/50 hover:bg-surface-raised"
              >
                {greeting}
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </article>
  );
}
