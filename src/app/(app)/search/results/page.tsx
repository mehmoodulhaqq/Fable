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
  const sort: SearchSort = params.sort === "popular" ? "popular" : "relevance";
  const categoryParam =
    typeof params.category === "string" ? params.category : null;
  const categories = type === "characters" ? await getDiscoveryCategories() : [];
  const activeCategory =
    type === "characters" && categoryParam
      ? (categories.find((category) => category.id === categoryParam) ?? null)
      : null;

  const characters =
    type === "characters"
      ? await searchCharacters(query, {
          categoryId: activeCategory?.id ?? null,
          sort,
        })
      : [];
  const creators = type === "creators" ? await searchCreators(query) : [];

  const resultCount =
    type === "characters" ? characters.length : creators.length;
  const filtersHref = `/search/results?${new URLSearchParams({
    q: query,
    ...(type === "creators" ? { type } : {}),
    ...(activeCategory ? { category: activeCategory.id } : {}),
    ...(sort === "popular" ? { sort } : {}),
  }).toString()}`;

  return (
    <section className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
      <div className="mb-6">
        <h1 className="text-3xl font-semibold tracking-tight">Search</h1>

        <SearchBar
          defaultValue={query}
          type={type}
          category={activeCategory?.id ?? null}
          sort={sort}
          remember
        />
      </div>

      <div className="mb-4">
        <SearchTypeTabs
          active={type}
          query={query}
          category={activeCategory?.id ?? null}
          sort={sort}
        />
      </div>

      {type === "characters" ? (
        <div>
          {categories.length > 0 ? (
            <SearchCategoryChips
              categories={categories}
              activeCategory={activeCategory?.id ?? null}
              query={query}
              sort={sort}
            />
          ) : null}

          <div>
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-muted">
                {resultCount > 0
                  ? `${resultCount} ${type === "characters" ? "character" : "creator"}${
                      resultCount === 1 ? "" : "s"
                    } for “${query}”`
                  : `No results for “${query}”`}
              </p>

              <Link
                href={filtersHref}
                aria-label="Sorting and filters"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-surface-raised"
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M4 6h16" />
                  <path d="M7 12h10" />
                  <path d="M10 18h4" />
                </svg>
                Sort
              </Link>
            </div>

            {characters.length > 0 ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {characters.map((character) => (
                  <CharacterCard
                    key={character.id}
                    id={character.id}
                    name={character.name}
                    tagline={character.tagline}
                    avatarUrl={character.avatarUrl}
                    chatCount={character.chatCount}
                    creatorName={character.creatorName}
                    layout="row"
                  />
                ))}
              </div>
            ) : (
              <EmptyState
                title="No characters matched"
                description="Try a different name or browse the categories on Home."
              />
            )}
          </div>
        </div>
      ) : creators.length > 0 ? (
        <div className="grid gap-2.5">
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
        <EmptyState
          title="No creators matched"
          description="Try a different display name or username."
        />
      )}
    </section>
  );
}
