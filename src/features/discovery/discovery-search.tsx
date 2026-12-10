"use client";

import Link from "next/link";
import { useSyncExternalStore, type FormEvent } from "react";
import { ROUTES } from "@/lib/constants";
import { cn } from "@/lib/utils";

const RECENT_SEARCHES_KEY = "fable.search.recent";
const RECENT_SEARCHES_EVENT = "fable:recent-searches";
const RECENT_SEARCH_LIMIT = 8;
const EMPTY_SEARCHES: string[] = [];

let cachedSearchesRaw: string | null | undefined;
let cachedSearches: string[] = EMPTY_SEARCHES;

export type SearchType = "characters" | "creators";

function parseSearches(raw: string | null): string[] {
  if (!raw) {
    return [];
  }

  try {
    const parsed: unknown = JSON.parse(raw);

    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .filter((value): value is string => typeof value === "string")
      .slice(0, RECENT_SEARCH_LIMIT);
  } catch {
    return [];
  }
}

function getSearchesSnapshot(): string[] {
  const raw = window.localStorage.getItem(RECENT_SEARCHES_KEY);

  if (raw !== cachedSearchesRaw) {
    cachedSearchesRaw = raw;
    cachedSearches = raw ? parseSearches(raw) : EMPTY_SEARCHES;
  }

  return cachedSearches;
}

function rememberSearch(term: string) {
  const cleaned = term.replace(/\s+/g, " ").trim().slice(0, 60);

  if (!cleaned) {
    return;
  }

  const stored = getSearchesSnapshot();
  const next = [cleaned, ...stored.filter((item) => item.toLowerCase() !== cleaned.toLowerCase())].slice(0, RECENT_SEARCH_LIMIT);

  window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event(RECENT_SEARCHES_EVENT));
}

function clearRecentSearches() {
  window.localStorage.removeItem(RECENT_SEARCHES_KEY);
  window.dispatchEvent(new Event(RECENT_SEARCHES_EVENT));
}

interface ResultsHrefOptions {
  query?: string;
  type?: SearchType;
  category?: string | null;
  sort?: string;
}

function resultsHref({
  query = "",
  type = "characters",
  category = null,
  sort = "relevance",
}: ResultsHrefOptions): string {
  const params = new URLSearchParams();

  if (query) {
    params.set("q", query);
  }

  if (type === "creators") {
    params.set("type", "creators");
  }

  if (category) {
    params.set("category", category);
  }

  if (sort && sort !== "relevance") {
    params.set("sort", sort);
  }

  const search = params.toString();

  return `${ROUTES.search}/results${search ? `?${search}` : ""}`;
}

function SearchIcon({ className }: { className?: string }) {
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
      <circle cx="11" cy="11" r="6.5" />
      <path d="m20 20-4.2-4.2" />
    </svg>
  );
}

function ArrowIcon({ className }: { className?: string }) {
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
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  );
}

export function SearchBar({
  defaultValue = "",
  type = "characters",
  category = null,
  sort = "relevance",
  remember = false,
  autoFocus = false,
}: {
  defaultValue?: string;
  type?: SearchType;
  category?: string | null;
  sort?: string;
  remember?: boolean;
  autoFocus?: boolean;
}) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    const form = event.currentTarget;
    const field = form.elements.namedItem("q");
    const value = field instanceof HTMLInputElement ? field.value : "";
    const query = value.trim();

    if (!query) {
      event.preventDefault();
      return;
    }

    if (remember) {
      rememberSearch(query);
    }
  }

  return (
    <form
      action={`${ROUTES.search}/results`}
      method="get"
      role="search"
      onSubmit={handleSubmit}
      className="flex min-h-12 items-center gap-2 rounded-lg bg-surface px-4 sm:px-6 transition-colors focus-within:border-primary"
    >
      <SearchIcon className="size-5 shrink-0 text-muted" />
      <input
        type="search"
        name="q"
        defaultValue={defaultValue}
        autoFocus={autoFocus}
        enterKeyHint="search"
        placeholder="Search characters and creators"
        aria-label="Search characters and creators"
        maxLength={60}
        className="flex-1 bg-transparent py-2 text-sm text-foreground placeholder:text-muted focus:outline-none"
      />
      {type === "creators" ? (
        <input type="hidden" name="type" value="creators" />
      ) : null}
      {category ? (
        <input type="hidden" name="category" value={category} />
      ) : null}
      {sort && sort !== "relevance" ? (
        <input type="hidden" name="sort" value={sort} />
      ) : null}
      <button
        type="submit"
        className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-raised hover:text-foreground"
        aria-label="Submit search"
      >
        <ArrowIcon className="size-4" />
      </button>
    </form>
  );
}

export function SearchLanding({ trending }: { trending: string[] }) {
  const recent = useSyncExternalStore(
    (callback) => {
      const handler = () => callback();
      window.addEventListener("storage", handler);
      window.addEventListener(RECENT_SEARCHES_EVENT, handler);
      return () => {
        window.removeEventListener("storage", handler);
        window.removeEventListener(RECENT_SEARCHES_EVENT, handler);
      };
    },
    () => getSearchesSnapshot(),
    () => EMPTY_SEARCHES,
  );

  return (
    <section className="p-6 sm:p-8 max-w-2xl mx-auto">
      <h1 className="text-2xl font-semibold tracking-tight mb-4">Search</h1>

      <SearchBar remember autoFocus />

      <section aria-labelledby="recent-searches-heading" className="mb-6">
        <div className="flex items-center justify-between gap-3 mb-3">
          <h2
            id="recent-searches-heading"
            className="text-sm font-semibold text-foreground"
          >
            Recent searches
          </h2>
          {recent.length > 0 ? (
            <button
              type="button"
              onClick={clearRecentSearches}
              className="text-xs font-medium text-muted transition-colors hover:text-primary"
            >
              Clear all
            </button>
          ) : null}
        </div>
        {recent.length > 0 ? (
          <ul className="flex flex-wrap gap-2">
            {recent.map((term) => (
              <li key={term}>
                <Link
                  href={resultsHref({ query: term })}
                  onClick={() => rememberSearch(term)}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3.5 text-sm text-foreground transition-colors hover:bg-surface"
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  >
                    <circle cx="11" cy="11" r="6" />
                    <path d="m20 20-4.2-4.2" />
                  </svg>
                  {term}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">Your recent searches will appear here.</p>
        )}
      </section>

      <section className="grid gap-3 mb-6">
        <h2 className="text-sm font-semibold text-foreground mb-3">Trending searches</h2>
        {trending.length > 0 ? (
          <ul className="grid grid-cols-2 gap-2">
            {trending.map((term) => (
              <li key={term}>
                <Link
                  href={resultsHref({ query: term })}
                  onClick={() => rememberSearch(term)}
                  className="flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm text-foreground transition-colors hover:bg-surface"
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  >
                    <path d="M3 17 9 11l4 4 8-8" />
                    <path d="M15 7h6v6" />
                  </svg>
                  <span className="truncate">{term}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">Trending characters will appear here once the catalog has data.</p>
        )}
      </section>
    </section>
  );
}

export function SearchTypeTabs({
  active,
  query,
  category,
  sort,
}: {
  active: SearchType;
  query: string;
  category: string | null;
  sort: string;
}) {
  const tabs: { value: SearchType; label: string }[] = [
    { value: "characters", label: "Characters" },
    { value: "creators", label: "Creators" },
  ];

  return (
    <div
      role="tablist"
      aria-label="Search result type"
      className="grid grid-cols-2 gap-2 rounded-lg border border-border bg-surface p-2"
    >
      {tabs.map((tab) => (
        <Link
          key={tab.value}
          role="tab"
          aria-selected={active === tab.value}
          href={resultsHref({ query, type: tab.value, category: tab.value === "characters" ? category : null, sort })}
          className={cn(
            "inline-flex min-h-9 items-center justify-center rounded-full text-sm font-medium transition-colors",
            active === tab.value
              ? "bg-primary text-primary-contrast"
              : "text-muted hover:text-foreground",
          )}
        >
          {tab.label}
        </Link>
      ))}
    </div>
  );
}

const categoryLinkClasses =
  "inline-flex min-h-11 shrink-0 snap-start items-center rounded-full border px-3.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary";

const inactiveCategoryClasses =
  "border-line bg-surface hover:border-primary/40 hover:bg-surface-raised hover:text-foreground";

const activeCategoryClasses =
  "border-primary bg-primary text-primary-contrast hover:border-primary hover:bg-primary hover:text-primary-contrast";

export function SearchCategoryChips({
  categories,
  activeCategory,
  query,
  sort,
}: {
  categories: { id: string; name: string }[];
  activeCategory: string | null;
  query: string;
  sort: string;
}) {
  if (categories.length === 0) {
    return null;
  }

  return (
    <nav
      aria-label="Filter results by category"
      className="flex snap-x snap-mandatory gap-2 overflow-x-auto scroll-px-4 px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      <Link
        href={resultsHref({ query, sort })}
        aria-current={!activeCategory ? "true" : undefined}
        className={cn(
          categoryLinkClasses,
          !activeCategory ? activeCategoryClasses : inactiveCategoryClasses,
        )}
      >
        All
      </Link>
      {categories.map((category) => (
        <Link
          key={category.id}
          href={resultsHref({ query, category: category.id, sort })}
          aria-current={activeCategory === category.id ? "true" : undefined}
          className={cn(
            categoryLinkClasses,
            activeCategory === category.id ? activeCategoryClasses : inactiveCategoryClasses,
          )}
        >
          {category.name}
        </Link>
      ))}
    </nav>
  );
}

export function DiscoverySearch({
  categories,
  activeCategory,
  sort,
}: {
  categories: { id: string; name: string }[];
  activeCategory: string | null;
  sort: "latest" | "trending";
}) {
  return (
    <section className="p-6 sm:p-8 max-w-3xl mx-auto">
      <div className="grid gap-4">
        <Link
          href={ROUTES.search}
          className="flex min-h-12 items-center gap-3 rounded-lg border border-border bg-surface px-4 text-sm text-muted transition-colors hover:border-muted/40 hover:text-foreground"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="6" />
            <path d="m20 20-4.2-4.2" />
          </svg>
          <span>Search characters and creators</span>
        </Link>

        <nav
          aria-label="Browse categories"
          className="mt-3 flex snap-x snap-mandatory gap-2 overflow-x-auto scroll-px-4 px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          <Link
            href={ROUTES.home}
            aria-current={!activeCategory && sort === "latest" ? "true" : undefined}
            className={cn(
              categoryLinkClasses,
              !activeCategory && sort === "latest" ? activeCategoryClasses : inactiveCategoryClasses,
            )}
          >
            All
          </Link>
          <Link
            href={`${ROUTES.home}?sort=trending`}
            aria-current={!activeCategory && sort === "trending" ? "true" : undefined}
            className={cn(
              categoryLinkClasses,
              !activeCategory && sort === "trending" ? activeCategoryClasses : inactiveCategoryClasses,
            )}
          >
            Trending
          </Link>
          {categories.map((category) => (
            <Link
              key={category.id}
              href={`${ROUTES.home}?category=${encodeURIComponent(category.id)}`}
              aria-current={activeCategory === category.id ? "true" : undefined}
              className={cn(
                categoryLinkClasses,
                activeCategory === category.id ? activeCategoryClasses : inactiveCategoryClasses,
              )}
            >
              {category.name}
            </Link>
          ))}
        </nav>
      </div>
    </section>
  );
}