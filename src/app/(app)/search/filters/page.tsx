
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { Button } from "@/components/form-controls";
import { ROUTES } from "@/lib/constants";
import {
  sanitizeSearchQuery,
  type SearchSort,
} from "@/server/services/discovery-service";

export const instant = false;

export const metadata: Metadata = {
  title: "Sorting and filters",
};

const sortOptions: {
  value: SearchSort;
  label: string;
  description: string;
}[] = [
  {
    value: "relevance",
    label: "Relevance",
    description: "Find the closest matches to your search first.",
  },
  {
    value: "popular",
    label: "Popularity",
    description: "Discover the most chatted-with characters first.",
  },
];

export default async function SearchFiltersPage({
  searchParams,
}: PageProps<"/search/filters">) {
  const params = await searchParams;

  const query = sanitizeSearchQuery(
    typeof params.q === "string" ? params.q : "",
  );

  if (!query) {
    redirect(ROUTES.search);
  }

  const type = params.type === "creators" ? "creators" : "characters";
  const activeSort: SearchSort =
    params.sort === "popular" ? "popular" : "relevance";

  const category =
    typeof params.category === "string" ? params.category : null;

  const buildResultsHref = (sort?: SearchSort) => {
    const resultsParams = new URLSearchParams({ q: query });

    if (type === "creators") {
      resultsParams.set("type", type);
    }

    if (category) {
      resultsParams.set("category", category);
    }

    if (sort && sort !== "relevance") {
      resultsParams.set("sort", sort);
    }

    return `/search/results?${resultsParams.toString()}`;
  };

  const resultsHref = buildResultsHref(activeSort);
  const resetHref = buildResultsHref("relevance");

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 sm:py-9 lg:px-8">
      <div className="mb-8">
        <Link
          href={resultsHref}
          className="mb-6 inline-flex min-h-10 items-center gap-2 rounded-full pr-3 text-sm font-medium text-muted transition-colors hover:text-foreground"
        >
          <span className="flex size-9 items-center justify-center rounded-full border border-border bg-surface transition-colors hover:border-primary/40">
            <BackIcon className="size-4" />
          </span>
          Back to results
        </Link>

        <div className="flex items-start gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <FilterIcon className="size-5" />
          </div>

          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Sorting &amp; filters
            </h1>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              Customize how your search results are displayed.
            </p>
          </div>
        </div>
      </div>

      <form
        action="/search/results"
        method="get"
        className="grid gap-6"
      >
        <input type="hidden" name="q" value={query} />

        {type === "creators" ? (
          <input type="hidden" name="type" value={type} />
        ) : null}

        {category ? (
          <input type="hidden" name="category" value={category} />
        ) : null}

        <section className="overflow-hidden rounded-2xl border border-border bg-surface">
          <div className="border-b border-border px-5 py-5 sm:px-6">
            <h2 className="font-semibold text-foreground">Sort results</h2>
            <p className="mt-1 text-xs text-muted">
              Choose what matters most when browsing.
            </p>
          </div>

          <fieldset className="grid gap-3 p-4 sm:p-5">
            <legend className="sr-only">Sort by</legend>

            {sortOptions.map((option) => {
              const active = activeSort === option.value;

              return (
                <label
                  key={option.value}
                  className={`group flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-all duration-200 ${
                    active
                      ? "border-primary bg-primary/5 ring-1 ring-primary/20"
                      : "border-border bg-background hover:border-primary/40 hover:bg-surface-raised"
                  }`}
                >
                  <input
                    type="radio"
                    name="sort"
                    value={option.value}
                    defaultChecked={active}
                    className="mt-1 size-4 shrink-0 accent-[var(--color-primary)]"
                  />

                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-3">
                      <span className="text-sm font-semibold text-foreground">
                        {option.label}
                      </span>

                      {active ? (
                        <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-primary">
                          Selected
                        </span>
                      ) : null}
                    </span>

                    <span className="mt-1 block text-xs leading-relaxed text-muted">
                      {option.description}
                    </span>
                  </span>
                </label>
              );
            })}
          </fieldset>
        </section>

        <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-background text-muted">
              <InfoIcon className="size-4" />
            </div>

            <div>
              <h2 className="text-sm font-semibold text-foreground">
                More filters coming later
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                Age, gender, and language filters will be added once their
                data model is decided. For now, you can sort your results
                by relevance or popularity.
              </p>
            </div>
          </div>
        </section>

        <div className="flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
          <Link
            href={resetHref}
            className="inline-flex min-h-11 items-center justify-center rounded-full px-5 text-sm font-medium text-muted transition-colors hover:bg-surface hover:text-foreground"
          >
            Reset sorting
          </Link>

          <Button type="submit" size="md">
            Apply filters
          </Button>
        </div>
      </form>
    </main>
  );
}

function BackIcon({ className }: { className?: string }) {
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
      <path d="m14 6-6 6 6 6" />
    </svg>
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

function InfoIcon({ className }: { className?: string }) {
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
      <path d="M12 11v5m0-8h.01" />
    </svg>
  );
}
