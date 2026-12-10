
import type { Metadata } from "next";
import Link from "next/link";

import { CharacterCard } from "@/components/character-card";
import { EmptyState } from "@/components/feedback-states";
import { DiscoverySearch } from "@/features/discovery/discovery-search";
import { ROUTES } from "@/lib/constants";
import {
  getDiscoveryCategories,
  getDiscoveryCharacters,
  type DiscoverySort,
} from "@/server/services/discovery-service";

export const instant = false;

export const metadata: Metadata = {
  title: "Home",
};

export default async function HomePage({
  searchParams,
}: PageProps<"/home">) {
  const params = await searchParams;

  const categoryParam =
    typeof params.category === "string" ? params.category : null;

  const sort: DiscoverySort =
    params.sort === "trending" ? "trending" : "latest";

  const categories = await getDiscoveryCategories();

  const activeCategory = categoryParam
    ? (categories.find((category) => category.id === categoryParam) ?? null)
    : null;

  const characters = await getDiscoveryCharacters({
    categoryId: activeCategory?.id ?? null,
    sort,
  });

  const title = activeCategory
    ? activeCategory.name
    : sort === "trending"
      ? "Trending characters"
      : "Discover your next story";

  const description = activeCategory
    ? `Explore characters from ${activeCategory.name.toLowerCase()} stories.`
    : sort === "trending"
      ? "Meet the characters people are talking to right now."
      : "Find fascinating personalities, start conversations, and create your own stories.";

  return (
    <main className="mx-auto w-full max-w-[1440px] space-y-10 px-4 pb-12 sm:px-6 sm:pb-16 lg:space-y-14 lg:px-8">
      {/* Hero */}
      <section className="relative isolate overflow-hidden rounded-[2rem] border border-border/70 bg-surface shadow-2xl shadow-black/10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-32 -z-10 h-[26rem] w-[26rem] rounded-full bg-primary/20 blur-[110px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-48 left-[25%] -z-10 h-[25rem] w-[25rem] rounded-full bg-accent/10 blur-[110px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-[12%] top-[18%] -z-10 h-40 w-40 rounded-full border border-primary/10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-[15%] top-[22%] -z-10 h-28 w-28 rounded-full border border-primary/10"
        />

        <div className="relative max-w-3xl px-6 py-12 sm:px-10 sm:py-16 lg:px-14 lg:py-20">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3.5 py-2 text-xs font-semibold text-primary backdrop-blur">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" />
            Your next conversation starts here
          </div>

          <h1 className="max-w-2xl text-balance text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
            Stories are better when you're{" "}
            <span className="bg-linear-to-r from-primary to-accent bg-clip-text text-transparent">
              part of them.
            </span>
          </h1>

          <p className="mt-6 max-w-xl text-pretty text-sm leading-7 text-muted sm:text-base sm:leading-8">
            Discover unique AI characters, explore different worlds, and
            create conversations that go wherever your imagination takes you.
          </p>

          <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              href="#discover"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-7 text-sm font-semibold text-primary-contrast shadow-lg shadow-primary/20 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-primary/25 active:scale-[0.98]"
            >
              Explore characters
              <span aria-hidden="true">↗</span>
            </Link>

            <Link
              href="/characters/new"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-border bg-background/60 px-7 text-sm font-semibold text-foreground backdrop-blur transition-colors hover:border-primary/40 hover:bg-surface-raised"
            >
              <span aria-hidden="true" className="text-primary">＋</span>
              Create a character
            </Link>
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-border/60 pt-6 text-xs font-medium text-muted sm:text-sm">
            <span className="inline-flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              Discover new personalities
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              Explore different worlds
            </span>
          </div>
        </div>
      </section>

      {/* Discovery */}
      <section id="discover" className="scroll-mt-24 space-y-8 lg:space-y-10">
        <header className="max-w-2xl">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-primary">
            Character discovery
          </p>

          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl lg:text-4xl">
            Find someone interesting.
          </h2>

          <p className="mt-3 text-sm leading-7 text-muted sm:text-base">
            Search, browse categories, and discover characters worth getting
            to know.
          </p>
        </header>

        <div className="rounded-3xl border border-border/70 bg-surface/60 p-3 shadow-lg shadow-black/5 backdrop-blur-sm sm:p-5">
          <DiscoverySearch
            categories={categories}
            activeCategory={activeCategory?.id ?? null}
            sort={sort}
          />
        </div>

        {/* Results heading */}
        <div className="flex flex-col gap-4 border-b border-border/70 pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <div className="mb-2 flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              <span className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
                {sort === "trending" ? "Popular right now" : "Explore"}
              </span>
            </div>

            <h3 className="text-xl font-bold tracking-tight sm:text-2xl">
              {title}
            </h3>

            <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-muted">
              {description}
            </p>
          </div>

          <div className="inline-flex w-fit shrink-0 items-center gap-2 rounded-full border border-border bg-surface px-4 py-2 text-xs font-semibold text-muted">
            <span className="text-foreground tabular-nums">
              {characters.length}
            </span>
            {characters.length === 1 ? "character" : "characters"}
          </div>
        </div>

        {characters.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4 lg:gap-6 2xl:grid-cols-5">
            {characters.map((character) => (
              <CharacterCard
                key={character.id}
                id={character.id}
                name={character.name}
                tagline={character.tagline}
                avatarUrl={character.avatarUrl}
                chatCount={character.chatCount}
                creatorName={character.creatorName}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-3xl border border-border/70 bg-surface/50 px-4 py-12 sm:px-8 sm:py-16">
            <EmptyState
              title="No characters found"
              description={
                activeCategory
                  ? "There aren't any public characters in this category yet. Try exploring another category."
                  : "There aren't any public characters to show here yet. Check back soon."
              }
              action={
                activeCategory || sort === "trending" ? (
                  <Link
                    href={ROUTES.home}
                    className="inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-contrast shadow-md shadow-primary/15 transition-all hover:-translate-y-0.5 hover:brightness-110"
                  >
                    Browse all characters
                  </Link>
                ) : undefined
              }
            />
          </div>
        )}
      </section>
    </main>
  );
}
