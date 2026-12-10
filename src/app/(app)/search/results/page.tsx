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
  const filtersHref = `/search/filters?${new URLSearchParams({
    q: query,
    ...(type === "creators" ? { type } : {}),
    ...(activeCategory ? { category: activeCategory.id } : {}),
    ...(sort === "popular" ? { sort } : {}),
  }).toString()}`;

  return (
    <div className="grid gap-4">
      <h1 className="text-2xl font-semibold tracking-tight">Search</h1>

      <SearchBar
        defaultValue={query}
        type={type}
        category={activeCategory?.id ?? null}
        sort={sort}
        remember
      />

      <SearchTypeTabs
        active={type}
        query={query}
        category={activeCategory?.id ?? null}
        sort={sort}
      />

      {type === "characters" ? (
        <SearchCategoryChips
          categories={categories}
          activeCategory={activeCategory?.id ?? null}
          query={query}
          sort={sort}
        />
      ) : null}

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
          <FilterIcon className="size-4" />
          Sort
        </Link>
      </div>

      {type === "characters" ? (
        characters.length > 0 ? (
          <div className="grid gap-2.5">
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
            action={
              <Link
                href={ROUTES.home}
                className="inline-flex min-h-10 items-center rounded-full border border-line bg-surface px-4 text-sm font-medium text-foreground transition-colors hover:bg-surface-raised"
              >
                Browse characters
              </Link>
            }
          />
        )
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
    </div>
  );
}

function FilterIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M4 6h16" />
      <path d="M7 12h10" />
      <path d="M10 18h4" />
    </svg>
  );
}
