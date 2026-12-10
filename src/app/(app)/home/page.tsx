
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

export default async function HomePage({ searchParams }: PageProps<"/home">) {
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
    <section className="mx-auto w-full max-w-7xl space-y-9 pb-10">
      {/* Hero */}
      <div className="relative isolate overflow-hidden rounded-3xl border border-border bg-surface px-6 py-10 sm:px-9 sm:py-14 lg:px-12 lg:py-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-32 -z-10 h-80 w-80 rounded-full bg-primary/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-40 left-1/3 -z-10 h-72 w-72 rounded-full bg-primary/10 blur-3xl"
        />

        <div className="relative max-w-2xl">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-border bg-background/70 px-3 py-1.5 text-xs font-medium text-muted backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
            Your next conversation starts here
          </div>

          <h1 className="max-w-xl text-balance text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
            Stories are better when you're{" "}
            <span className="text-primary">part of them.</span>
          </h1>

          <p className="mt-5 max-w-lg text-pretty text-sm leading-7 text-muted sm:text-base">
            Discover unique AI characters, explore different worlds, and
            create conversations that go wherever your imagination takes you.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="#discover"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-sm transition hover:brightness-105 active:scale-[0.98]"
            >
              Explore characters
              <span aria-hidden="true">↗</span>
            </Link>

            <Link
              href="/characters/new"
              className="inline-flex min-h-11 items-center justify-center rounded-full border border-border bg-background/70 px-6 text-sm font-medium text-foreground transition hover:bg-surface-raised"
            >
              Create a character
            </Link>
          </div>
        </div>
      </div>

      {/* Discovery */}
      <div id="discover" className="scroll-mt-24 space-y-7">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
            Character discovery
          </p>
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Find someone interesting.
          </h2>
          <p className="max-w-xl text-sm leading-6 text-muted">
            Search, browse categories, and discover characters worth getting
            to know.
          </p>
        </div>

        <DiscoverySearch
          categories={categories}
          activeCategory={activeCategory?.id ?? null}
          sort={sort}
        />

        {/* Results heading */}
        <div className="flex flex-wrap items-end justify-between gap-3 pt-2">
          <div>
            <h3 className="text-xl font-semibold tracking-tight sm:text-2xl">
              {title}
            </h3>
            <p className="mt-1 text-sm text-muted">{description}</p>
          </div>

          <div className="rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-muted">
            {characters.length} {characters.length === 1 ? "character" : "characters"}
          </div>
        </div>

        {characters.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4 xl:gap-6">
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
          <div className="rounded-3xl border border-border bg-surface/50 px-4 py-10 sm:px-8">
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
                    className="inline-flex min-h-10 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:brightness-105"
                  >
                    Browse all characters
                  </Link>
                ) : undefined
              }
            />
          </div>
        )}
      </div>
    </section>
  );
}
