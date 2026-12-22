
import Image from "next/image";
import Link from "next/link";

import { getInitials } from "@/lib/utils";
import type { CharacterProfile } from "@/server/services/character-service";

function CharacterAvatar({
  character,
}: {
  character: CharacterProfile;
}) {
  return (
    <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-border/70 bg-surface-raised">
      {character.avatarUrl ? (
        <Image
          src={character.avatarUrl}
          alt={character.name}
          fill
          sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
          unoptimized
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center bg-linear-to-br from-primary/20 via-surface-raised to-accent/20">
          <span className="text-4xl font-bold text-foreground">
            {getInitials(character.name)}
          </span>
        </div>
      )}

      <span
        className={`absolute left-3 top-3 rounded-full border px-3 py-1.5 text-xs font-semibold backdrop-blur-xl ${
          character.visibility === "private"
            ? "border-amber-400/25 bg-amber-950/75 text-amber-200"
            : "border-emerald-400/25 bg-emerald-950/75 text-emerald-200"
        }`}
      >
        {character.visibility === "private" ? "Private" : "Public"}
      </span>
    </div>
  );
}

export function MyCharactersList({
  characters,
}: {
  characters: CharacterProfile[];
}) {
  if (characters.length === 0) {
    return (
      <section className="rounded-3xl border border-dashed border-border bg-surface/50 px-5 py-16 text-center sm:px-10">
        <div className="mx-auto flex size-16 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10 text-3xl text-primary">
          ✦
        </div>

        <h2 className="mt-6 text-xl font-bold tracking-tight">
          Your collection is empty
        </h2>

        <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-muted">
          You haven&apos;t created any characters yet. Bring your first character
          to life and they will appear here.
        </p>

        <Link
          href="/characters/new"
          className="mt-7 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-white transition-all hover:-translate-y-0.5 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <span aria-hidden="true">＋</span>
          Create your first character
        </Link>
      </section>
    );
  }

  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {characters.map((character) => (
        <article
          key={character.id}
          className="group min-w-0 overflow-hidden rounded-3xl border border-border/70 bg-surface/80 p-3 shadow-lg shadow-black/5 transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-xl hover:shadow-black/10"
        >
          <Link
            href={`/characters/${character.id}/chat`}
            aria-label={`Chat with ${character.name}`}
            className="block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <CharacterAvatar character={character} />

            <div className="px-2 pb-2 pt-4">
              <div className="min-w-0">
                <h2 className="truncate text-lg font-bold tracking-tight">
                  {character.name}
                </h2>

                <p className="mt-1 line-clamp-2 min-h-10 text-sm leading-5 text-muted">
                  {character.tagline}
                </p>
              </div>

              {character.categories.length > 0 ? (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {character.categories.slice(0, 3).map((category) => (
                    <span
                      key={category.id}
                      className="rounded-full border border-border/70 bg-surface-raised px-2.5 py-1 text-[11px] font-medium text-muted"
                    >
                      {category.name}
                    </span>
                  ))}

                  {character.categories.length > 3 ? (
                    <span className="rounded-full border border-border/70 bg-surface-raised px-2.5 py-1 text-[11px] font-medium text-muted">
                      +{character.categories.length - 3}
                    </span>
                  ) : null}
                </div>
              ) : null}

              <div className="mt-5 flex items-center justify-between gap-3 border-t border-border/70 pt-4">
                <span className="text-xs text-muted">
                  {character.chatCount}{" "}
                  {character.chatCount === 1 ? "chat" : "chats"}
                </span>
              </div>
            </div>
          </Link>

          <div className="flex items-center justify-end gap-2 px-2 pb-2">
            <Link
              href={`/characters/${character.id}`}
              className="inline-flex min-h-9 items-center justify-center rounded-lg border border-border px-3 text-xs font-semibold transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              View
            </Link>

            <Link
              href={`/characters/${character.id}/edit`}
              className="inline-flex min-h-9 items-center justify-center rounded-lg bg-primary/10 px-3 text-xs font-semibold text-primary transition-colors hover:bg-primary/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              Edit
            </Link>
          </div>
        </article>
      ))}
    </div>
  );
}
