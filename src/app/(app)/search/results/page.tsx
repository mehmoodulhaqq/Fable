
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { CharacterCard } from "@/components/character-card";
import { CreatorCard } from "@/components/creator-card";
import { EmptyState } from "@/components/feedback-states";
import {
  SearchBar,
  SearchCategoryChips,
  SearchTypeTabs,
  type SearchType,
} from "@/features/discovery/discovery-search";
import { ROUTES } from "@/lib/constants";
import {
  getDiscoveryCategories,
  sanitizeSearchQuery,
  searchCharacters,
  searchCreators,
  type SearchSort,
} from "@/server/services/discovery-service";

export const instant = false;

export const metadata: Metadata = {
  title: "Search results",
};

export default async function SearchResultsPage({
  searchParams,
}: PageProps<"/search/results">) {
  const params = await searchParams;

  const query = sanitizeSearchQuery(
    typeof params.q === "string" ? params.q : "",
  );

  if (!query) {
    redirect(ROUTES.search);
  }

  const type: SearchType =
    params.type === "creators" ? "creators" : "characters";

  const sort: SearchSort =
    params.sort === "popular" ? "popular" : "relevance";

  const categoryParam =
    typeof params.category === "string" ? params.category : null;

  // Start independent requests together. When a category is selected,
  // search it while the category list is loading.
  const [categories, initialCharacters, creators] = await Promise.all([
    type === "characters"
      ? getDiscoveryCategories()
      : Promise.resolve([]),

    type === "characters"
      ? searchCharacters(query, {
          categoryId: categoryParam,
          sort,
        })
      : Promise.resolve([]),

    type === "creators"
      ? searchCreators(query)
      : Promise.resolve([]),
  ]);

  const activeCategory =
    type === "characters" && categoryParam
      ? (categories.find((category) => category.id === categoryParam) ?? null)
      : null;

  // Preserve the previous behavior: an unknown category is ignored,
  // and the user sees the unfiltered character search.
  const characters =
    type !== "characters"
      ? []
      : categoryParam && !activeCategory
        ? await searchCharacters(query, { sort })
        : initialCharacters;

  const resultCount =
    type === "characters" ? characters.length : creators.length;

  const filtersHref = `/search/filters?${new URLSearchParams({
    q: query,
    ...(type === "creators" ? { type } : {}),
    ...(activeCategory ? { category: activeCategory.id } : {}),
    ...(sort === "popular" ? { sort } : {}),
  }).toString()}`;

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      {/* Search header */}
      <header className="mb-7">
        <div className="mb-5">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-primary">
            Explore Fable
          </p>

          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Search results
          </h1>

          <p className="mt-1 text-sm text-muted">
            Discover characters and creators across Fable.
          </p>
        </div>

        <SearchBar
          defaultValue={query}
          type={type}
          category={activeCategory?.id ?? null}
          sort={sort}
          remember
        />
      </header>

      {/* Search type */}
      <div className="mb-6 max-w-md">
        <SearchTypeTabs
          active={type}
          query={query}
          category={activeCategory?.id ?? null}
          sort={sort}
        />
      </div>

      {/* Character results */}
      {type === "characters" ? (
        <div className="grid gap-5">
          {categories.length > 0 ? (
            <SearchCategoryChips
              categories={categories}
              activeCategory={activeCategory?.id ?? null}
              query={query}
              sort={sort}
            />
          ) : null}

          <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-foreground">
                {resultCount > 0
                  ? `${resultCount} ${resultCount === 1 ? "character" : "characters"} found`
                  : "No characters found"}
              </h2>

              <p className="mt-1 text-xs text-muted">
                Results for{" "}
                <span className="font-medium text-foreground">
                  “{query}”
                </span>
                {activeCategory ? (
                  <>
                    {" "}in{" "}
                    <span className="font-medium text-foreground">
                      {activeCategory.name}
                    </span>
                  </>
                ) : null}
              </p>
            </div>

            <Link
              href={filtersHref}
              aria-label="Sorting and filters"
              className="inline-flex min-h-10 w-fit items-center gap-2 rounded-full border border-border bg-surface px-4 text-sm font-medium text-foreground transition-all hover:border-primary/40 hover:bg-surface-raised"
            >
              <FilterIcon className="size-4 text-muted" />
              Sort &amp; filter
              {sort === "popular" ? (
                <span className="size-1.5 rounded-full bg-primary" />
              ) : null}
            </Link>
          </div>

          {characters.length > 0 ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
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
            <div className="py-8">
              <EmptyState
                title="No characters matched"
                description="Try another name or browse the categories on Home to discover more characters."
              />

              <div className="mt-5 flex justify-center">
                <Link
                  href={ROUTES.home}
                  className="inline-flex min-h-10 items-center justify-center rounded-full bg-primary px-5 text-sm font-medium text-primary-contrast transition-opacity hover:opacity-90"
                >
                  Explore characters
                </Link>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Creator results */
        <div className="grid gap-4">
          <div className="border-b border-border pb-4">
            <h2 className="text-base font-semibold text-foreground">
              {resultCount > 0
                ? `${resultCount} ${resultCount === 1 ? "creator" : "creators"} found`
                : "No creators found"}
            </h2>

            <p className="mt-1 text-xs text-muted">
              Creators matching “
              <span className="font-medium text-foreground">{query}</span>”
            </p>
          </div>

          {creators.length > 0 ? (
            <div className="grid gap-3 sm:gap-4">
              {creators.map((creator) => (
                <CreatorCard
                  key={creator.id}
                  id={creator.id}
                  displayName={creator.displayName}
                  username={creator.username}
                  description={creator.description}
                  avatarUrl={creator.avatarUrl}
                />
              ))}
            </div>
          ) : (
            <div className="py-8">
              <EmptyState
                title="No creators matched"
                description="Try a different display name or username to find the creator you're looking for."
              />
            </div>
          )}
        </div>
      )}
    </main>
  );
}

function FilterIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M4 7h16M7 12h10m-7 5h4" />
      <circle cx="8" cy="7" r="1.5" fill="currentColor" />
      <circle cx="15" cy="12" r="1.5" fill="currentColor" />
      <circle cx="12" cy="17" r="1.5" fill="currentColor" />
    </svg>
  );
}
