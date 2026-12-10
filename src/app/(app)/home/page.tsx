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
      ? "Trending now"
      : "Fresh stories";
  const description = activeCategory
    ? `Characters who live in ${activeCategory.name.toLowerCase()} stories.`
    : sort === "trending"
      ? "The characters everyone is talking to."
      : "New and noteworthy characters to meet.";

  return (
    <div className="grid gap-5">
      <DiscoverySearch
        categories={categories}
        activeCategory={activeCategory?.id ?? null}
        sort={sort}
      />

      <section aria-labelledby="home-feed-heading" className="grid gap-3">
        <div className="flex items-end justify-between gap-3">
          <div className="grid gap-0.5">
            <h1
              id="home-feed-heading"
              className="text-2xl font-semibold tracking-tight"
            >
              {title}
            </h1>
            <p className="text-sm text-muted">{description}</p>
          </div>
        </div>

        {characters.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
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
          <EmptyState
            title="Nothing here yet"
            description={
              activeCategory
                ? "No public characters are listed in this category yet."
                : "Public characters will appear here as creators share them."
            }
            action={
              activeCategory || sort === "trending" ? (
                <Link
                  href={ROUTES.home}
                  className="inline-flex min-h-10 items-center rounded-full border border-line bg-surface px-4 text-sm font-medium text-foreground transition-colors hover:bg-surface-raised"
                >
                  Browse all characters
                </Link>
              ) : undefined
            }
          />
        )}
      </section>
    </div>
  );
}
