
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

  const next = [
    cleaned,
    ...stored.filter(
      (item) => item.toLowerCase() !== cleaned.toLowerCase(),
    ),
  ].slice(0, RECENT_SEARCH_LIMIT);

  window.localStorage.setItem(
    RECENT_SEARCHES_KEY,
    JSON.stringify(next),
  );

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

function TrendingIcon({ className }: { className?: string }) {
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
      <path d="m3 17 6-6 4 4 8-8" />
      <path d="M15 7h6v6" />
    </svg>
  );
}

function ClockIcon({ className }: { className?: string }) {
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
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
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
      className="group flex min-h-[58px] items-center gap-3 rounded-2xl border border-border bg-surface px-4 shadow-sm transition-all duration-200 focus-within:border-primary/60 focus-within:bg-surface-raised focus-within:shadow-lg focus-within:shadow-primary/5 sm:px-5"
    >
      <SearchIcon className="size-5 shrink-0 text-muted transition-colors group-focus-within:text-primary" />

      <input
        type="search"
        name="q"
        defaultValue={defaultValue}
        autoFocus={autoFocus}
        enterKeyHint="search"
        placeholder="Search characters and creators..."
        aria-label="Search characters and creators"
        maxLength={60}
        className="min-w-0 flex-1 bg-transparent py-3 text-sm text-foreground outline-none placeholder:text-muted/80"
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
        className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-contrast transition-all duration-200 hover:brightness-110 active:scale-95"
        aria-label="Submit search"
      >
        <ArrowIcon className="size-4" />
      </button>
    </form>
  );
}

export function SearchLanding({
  trending,
}: {
  trending: string[];
}) {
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
    <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <div className="relative mb-9 overflow-hidden rounded-3xl border border-border bg-surface px-5 py-9 sm:px-9 sm:py-12">
        <div className="pointer-events-none absolute -right-20 -top-24 size-64 rounded-full bg-primary/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-16 size-56 rounded-full bg-primary/5 blur-3xl" />

        <div className="relative mx-auto max-w-2xl">
          <div className="mb-3 flex items-center gap-2">
            <span className="size-1.5 rounded-full bg-primary" />
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
              Discover Fable
            </p>
          </div>

          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Find your next{" "}
            <span className="text-primary">story.</span>
          </h1>

          <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted sm:text-base">
            Discover characters, meet creators, and explore worlds
            waiting to be experienced.
          </p>

          <div className="mt-7">
            <SearchBar remember autoFocus />
          </div>

          <p className="mt-3 text-xs text-muted">
            Search by character name, personality, story, or creator.
          </p>
        </div>
      </div>

      <div className="grid gap-9 sm:gap-10">
        <section aria-labelledby="recent-searches-heading">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex size-8 items-center justify-center rounded-lg bg-surface text-muted">
                <ClockIcon className="size-4" />
              </div>
              <div>
                <h2
                  id="recent-searches-heading"
                  className="text-sm font-semibold text-foreground"
                >
                  Recent searches
                </h2>
                <p className="text-xs text-muted">
                  Pick up where you left off.
                </p>
              </div>
            </div>

            {recent.length > 0 ? (
              <button
                type="button"
                onClick={clearRecentSearches}
                className="rounded-lg px-2 py-1.5 text-xs font-medium text-muted transition-colors hover:bg-surface-raised hover:text-primary"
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
                    className="inline-flex min-h-10 max-w-full items-center gap-2 rounded-full border border-border bg-surface px-3.5 text-sm text-foreground transition-all hover:border-primary/40 hover:bg-surface-raised"
                  >
                    <SearchIcon className="size-3.5 shrink-0 text-muted" />
                    <span className="truncate">{term}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex items-center gap-3 rounded-2xl border border-dashed border-border bg-surface/50 px-4 py-5">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-surface text-muted">
                <ClockIcon className="size-4" />
              </div>
              <p className="text-sm text-muted">
                Your recent searches will appear here.
              </p>
            </div>
          )}
        </section>

        <section aria-labelledby="trending-searches-heading">
          <div className="mb-4 flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <TrendingIcon className="size-4" />
            </div>
            <div>
              <h2
                id="trending-searches-heading"
                className="text-sm font-semibold text-foreground"
              >
                Trending searches
              </h2>
              <p className="text-xs text-muted">
                See what people are exploring.
              </p>
            </div>
          </div>

          {trending.length > 0 ? (
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {trending.map((term, index) => (
                <li key={term}>
                  <Link
                    href={resultsHref({ query: term })}
                    onClick={() => rememberSearch(term)}
                    className="group flex min-h-[58px] items-center gap-3 rounded-xl border border-border bg-surface px-4 transition-all hover:border-primary/40 hover:bg-surface-raised"
                  >
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-background text-xs font-semibold tabular-nums text-muted transition-colors group-hover:bg-primary/10 group-hover:text-primary">
                      {String(index + 1).padStart(2, "0")}
                    </span>

                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
                      {term}
                    </span>

                    <ArrowIcon className="size-4 shrink-0 text-muted transition-all group-hover:translate-x-1 group-hover:text-primary" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="rounded-2xl border border-dashed border-border bg-surface/50 px-4 py-5">
              <p className="text-sm text-muted">
                Trending characters will appear here once the catalog has
                data.
              </p>
            </div>
          )}
        </section>
      </div>
    </main>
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
      className="grid grid-cols-2 gap-1 rounded-xl border border-border bg-surface p-1.5"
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
            "inline-flex min-h-10 items-center justify-center rounded-lg px-3 text-sm font-medium transition-all",
            active === tab.value
              ? "bg-primary text-primary-contrast shadow-sm"
              : "text-muted hover:bg-surface-raised hover:text-foreground",
          )}
        >
          {tab.label}
        </Link>
      ))}
    </div>
  );
}

const categoryLinkClasses =
  "inline-flex min-h-10 shrink-0 snap-start items-center rounded-full border px-4 text-sm font-medium transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

const inactiveCategoryClasses =
  "border-border bg-surface text-muted hover:border-primary/40 hover:bg-surface-raised hover:text-foreground";

const activeCategoryClasses =
  "border-primary bg-primary text-primary-contrast shadow-sm shadow-primary/10";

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
      className="flex snap-x snap-mandatory gap-2 overflow-x-auto px-1 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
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
          href={resultsHref({
            query,
            category: category.id,
            sort,
          })}
          aria-current={
            activeCategory === category.id ? "true" : undefined
          }
          className={cn(
            categoryLinkClasses,
            activeCategory === category.id
              ? activeCategoryClasses
              : inactiveCategoryClasses,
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
    <section className="mx-auto w-full max-w-4xl px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
      <div className="grid gap-5">
        <Link
          href={ROUTES.search}
          className="group flex min-h-[58px] items-center gap-3 rounded-2xl border border-border bg-surface px-4 text-sm text-muted shadow-sm transition-all hover:border-primary/40 hover:bg-surface-raised hover:text-foreground sm:px-5"
        >
          <SearchIcon className="size-5 shrink-0 transition-colors group-hover:text-primary" />
          <span className="flex-1">
            Search characters and creators
          </span>
          <ArrowIcon className="size-4 shrink-0 transition-transform group-hover:translate-x-1" />
        </Link>

        <nav
          aria-label="Browse categories"
          className="flex snap-x snap-mandatory gap-2 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          <Link
            href={ROUTES.home}
            scroll={false}
            aria-current={
              !activeCategory && sort === "latest" ? "true" : undefined
            }
            className={cn(
              categoryLinkClasses,
              !activeCategory && sort === "latest"
                ? activeCategoryClasses
                : inactiveCategoryClasses,
            )}
          >
            All
          </Link>

          <Link
            href={`${ROUTES.home}?sort=trending`}
            scroll={false}
            aria-current={
              !activeCategory && sort === "trending" ? "true" : undefined
            }
            className={cn(
              categoryLinkClasses,
              !activeCategory && sort === "trending"
                ? activeCategoryClasses
                : inactiveCategoryClasses,
            )}
          >
            Trending
          </Link>

          {categories.map((category) => (
            <Link
              key={category.id}
              href={`${ROUTES.home}?category=${encodeURIComponent(category.id)}`}
              scroll={false}
              aria-current={
                activeCategory === category.id ? "true" : undefined
              }
              className={cn(
                categoryLinkClasses,
                activeCategory === category.id
                  ? activeCategoryClasses
                  : inactiveCategoryClasses,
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
