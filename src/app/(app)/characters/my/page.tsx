import type { Metadata } from "next";
import Link from "next/link";

import { GoogleSignInButton } from "@/features/auth/sign-in-button";
import { MyCharactersList } from "@/features/characters/my-characters-list";
import { getCurrentUser } from "@/server/security/authorization";
import { getMyCharacters } from "@/server/services/my-characters-service";

export const instant = false;

export const metadata: Metadata = {
  title: "My Characters",
};

export default async function MyCharactersPage() {
  const user = await getCurrentUser().catch(() => null);

  if (!user) {
    return (
      <main className="mx-auto flex min-h-[65vh] w-full max-w-4xl items-center justify-center px-4 py-10">
        <section className="w-full max-w-md rounded-3xl border border-border bg-surface p-7 text-center shadow-xl sm:p-10">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10 text-3xl text-primary">
            ✦
          </div>

          <h1 className="mt-6 text-2xl font-bold tracking-tight">
            Your characters await
          </h1>

          <p className="mt-3 text-sm leading-7 text-muted">
            Sign in to view and manage the characters you've created,
            including your private characters.
          </p>

          <div className="mt-7">
            <GoogleSignInButton />
          </div>

          <Link
            href="/home"
            className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-muted transition-colors hover:text-foreground"
          >
            <span aria-hidden="true">←</span>
            Back to Discover
          </Link>
        </section>
      </main>
    );
  }

  const characters = await getMyCharacters(user.id);

  return (
    <main className="relative mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-0 -z-10 size-80 -translate-x-1/2 rounded-full bg-primary/10 blur-[130px]"
      />

      <header className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-primary">
            <span className="size-1.5 rounded-full bg-primary" />
            Your creations
          </div>

          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            My Characters
          </h1>

          <p className="mt-2 max-w-xl text-sm leading-7 text-muted sm:text-base">
            All the characters you've brought to life, in one place.
            Manage your creations and control their visibility.
          </p>
        </div>

        <Link
          href="/characters/new"
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-white shadow-lg shadow-primary/15 transition-all hover:-translate-y-0.5 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <span aria-hidden="true" className="text-lg">
            +
          </span>
          Create character
        </Link>
      </header>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-5">
        <div>
          <h2 className="font-semibold tracking-tight">
            Your collection
          </h2>

          <p className="mt-1 text-sm text-muted">
            {characters.length}{" "}
            {characters.length === 1 ? "character" : "characters"} created
          </p>
        </div>

        <Link
          href="/profile"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted transition-colors hover:text-primary"
        >
          <span aria-hidden="true">←</span>
          Back to profile
        </Link>
      </div>

      <MyCharactersList characters={characters} />
    </main>
  );
}