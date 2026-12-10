"use client";

import Link from "next/link";
import {
  useSyncExternalStore,
  type FormEvent,
} from "react";
import { ROUTES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type {
  DiscoveryCategory,
  SearchSort,
} from "@/server/services/discovery-service";

const RECENT_SEARCHES_KEY = "fable.search.recent";
const RECENT_SEARCHES_EVENT = "fable:recent-searches";
const RECENT_SEARCH_LIMIT = 8;
const EMPTY_SEARCHES: string[] = [];

export type SearchType = "characters" | "creators";

let cachedSearchesRaw: string | null | undefined;
let cachedSearches: string[] = [];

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
    cachedSearches = parseSearches(raw);
  }

  return cachedSearches;
}

function getSearchesServerSnapshot(): string[] {
  return EMPTY_SEARCHES;
}

function subscribeToSearches(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(RECENT_SEARCHES_EVENT, callback);

  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(RECENT_SEARCHES_EVENT, callback);
  };
}

function rememberSearch(term: string) {
  const cleaned = term.replace(/\s+/g, " ").trim().slice(0, 60);

  if (!cleaned) {
    return;
  }

  const next = [
    cleaned,
    ...getSearchesSnapshot().filter(
      (item) => item.toLowerCase() !== cleaned.toLowerCase(),
    ),
  ].slice(0, RECENT_SEARCH_LIMIT);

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
  sort?: SearchSort;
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

  if (sort === "popular") {
    params.set("sort", "popular");
  }

  const search = params.toString();

  return `${ROUTES.search}/results${search ? `?${search}` : ""}`;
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
  sort?: SearchSort;
  remember?: boolean;
  autoFocus?: boolean;
}) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    const value = new FormData(event.currentTarget).get("q");
    const query = typeof value === "string" ? value : "";

    if (!query.trim()) {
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
      className="flex min-h-12 items-center gap-2 rounded-2xl border border-line bg-surface px-4 transition-colors focus-within:border-primary"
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
        className="min-w-0 flex-1 bg-transparent py-2 text-sm text-foreground placeholder:text-muted/80 focus:outline-none"
      />
      {type === "creators" ? (
        <input type="hidden" name="type" value="creators" />
      ) : null}
      {category ? (
        <input type="hidden" name="category" value={category} />
      ) : null}
      {sort === "popular" ? (
        <input type="hidden" name="sort" value="popular" />
      ) : null}
      <button
        type="submit"
        className="inline-flex size-8 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-raised hover:text-foreground"
        aria-label="Submit search"
      >
        <ArrowIcon className="size-4" />
      </button>
    </form>
  );
}

export function SearchLanding({ trending }: { trending: string[] }) {
  const recent = useSyncExternalStore(
    subscribeToSearches,
    getSearchesSnapshot,
    getSearchesServerSnapshot,
  );

  return (
    <div className="grid gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">Search</h1>

      <SearchBar remember autoFocus />

      <section aria-labelledby="recent-searches-heading" className="grid gap-2">
        <div className="flex items-center justify-between gap-3">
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
              className="text-xs font-medium text-muted transition-colors hover:text-accent"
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
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 text-sm text-foreground transition-colors hover:bg-surface-raised"
                >
                  <HistoryIcon className="size-3.5 text-muted" />
                  {term}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">
            Your recent searches will appear here.
          </p>
        )}
      </section>

      <section aria-labelledby="trending-searches-heading" className="grid gap-2">
        <h2
          id="trending-searches-heading"
          className="text-sm font-semibold text-foreground"
        >
          Trending searches
        </h2>
        {trending.length > 0 ? (
          <ul className="grid gap-1">
            {trending.map((term) => (
              <li key={term}>
                <Link
                  href={resultsHref({ query: term })}
                  onClick={() => rememberSearch(term)}
                  className="flex min-h-11 items-center gap-3 rounded-xl px-2 text-sm text-foreground transition-colors hover:bg-surface"
                >
                  <TrendIcon className="size-4 shrink-0 text-accent" />
                  <span className="truncate">{term}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">
            Trending characters will appear here once the catalog has data.
          </p>
        )}
      </section>
    </div>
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
  sort: SearchSort;
}) {
  const tabs: { value: SearchType; label: string }[] = [
    { value: "characters", label: "Characters" },
    { value: "creators", label: "Creators" },
  ];

  return (
    <div
      role="tablist"
      aria-label="Search result type"
      className="grid grid-cols-2 gap-1 rounded-full border border-line bg-surface p-1"
    >
      {tabs.map((tab) => (
        <Link
          key={tab.value}
          role="tab"
          aria-selected={active === tab.value}
          href={resultsHref({
            query,
            type: tab.value,
            category: tab.value === "characters" ? category : null,
            sort,
          })}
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

export function SearchCategoryChips({
  categories,
  activeCategory,
  query,
  sort,
}: {
  categories: DiscoveryCategory[];
  activeCategory: string | null;
  query: string;
  sort: SearchSort;
}) {
  if (categories.length === 0) {
    return null;
  }

  return (
    <nav
      aria-label="Filter results by category"
      className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:-mx-6 sm:px-6 [&::-webkit-scrollbar]:hidden"
    >
      <CategoryChip href={resultsHref({ query, sort })} label="All" active={!activeCategory} />
      {categories.map((category) => (
        <CategoryChip
          key={category.id}
          href={resultsHref({ query, category: category.id, sort })}
          label={category.name}
          active={activeCategory === category.id}
        />
      ))}
    </nav>
  );
}

function CategoryChip({
  href,
  label,
  active,
}: {
  href: string;
  label: string;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "true" : undefined}
      className={cn(
        "inline-flex min-h-10 shrink-0 items-center rounded-full border px-4 text-sm font-medium transition-colors",
        active
          ? "border-primary bg-primary text-primary-contrast"
          : "border-line bg-surface text-foreground hover:bg-surface-raised",
      )}
    >
      {label}
    </Link>
  );
}

export function DiscoverySearch({
  categories,
  activeCategory,
  sort,
}: {
  categories: DiscoveryCategory[];
  activeCategory: string | null;
  sort: "latest" | "trending";
}) {
  return (
    <div className="grid gap-3">
      <Link
        href={ROUTES.search}
        className="flex min-h-12 items-center gap-3 rounded-2xl border border-line bg-surface px-4 text-sm text-muted transition-colors hover:border-muted/40 hover:text-foreground"
      >
        <SearchIcon className="size-5 shrink-0" />
        <span>Search characters and creators</span>
      </Link>

      <nav
        aria-label="Browse categories"
        className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:-mx-6 sm:px-6 [&::-webkit-scrollbar]:hidden"
      >
        <Link
          href={ROUTES.home}
          aria-current={!activeCategory && sort === "latest" ? "true" : undefined}
          className={cn(
            "inline-flex min-h-10 shrink-0 items-center rounded-full border px-4 text-sm font-medium transition-colors",
            !activeCategory && sort === "latest"
              ? "border-primary bg-primary text-primary-contrast"
              : "border-line bg-surface text-foreground hover:bg-surface-raised",
          )}
        >
          All
        </Link>
        <Link
          href={`${ROUTES.home}?sort=trending`}
          aria-current={!activeCategory && sort === "trending" ? "true" : undefined}
          className={cn(
            "inline-flex min-h-10 shrink-0 items-center rounded-full border px-4 text-sm font-medium transition-colors",
            !activeCategory && sort === "trending"
              ? "border-primary bg-primary text-primary-contrast"
              : "border-line bg-surface text-foreground hover:bg-surface-raised",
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
              "inline-flex min-h-10 shrink-0 items-center rounded-full border px-4 text-sm font-medium transition-colors",
              activeCategory === category.id
                ? "border-primary bg-primary text-primary-contrast"
                : "border-line bg-surface text-foreground hover:bg-surface-raised",
            )}
          >
            {category.name}
          </Link>
        ))}
      </nav>
    </div>
  );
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

function HistoryIcon({ className }: { className?: string }) {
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
      <path d="M3 12a9 9 0 1 0 3-6.7" />
      <path d="M3 4v5h5" />
      <path d="M12 7.5V12l3 2" />
    </svg>
  );
}

function TrendIcon({ className }: { className?: string }) {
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
      <path d="M3 17 9 11l4 4 8-8" />
      <path d="M15 7h6v6" />
    </svg>
  );
}
