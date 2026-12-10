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

const sortOptions: { value: SearchSort; label: string; description: string }[] =
  [
    {
      value: "relevance",
      label: "Relevance",
      description: "Closest matches to your search first.",
    },
    {
      value: "popular",
      label: "Popularity",
      description: "The most chatted-with characters first.",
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
  const activeSort: SearchSort = params.sort === "popular" ? "popular" : "relevance";
  const category =
    typeof params.category === "string" ? params.category : null;

  const resultsParams = new URLSearchParams({ q: query });

  if (type === "creators") {
    resultsParams.set("type", type);
  }

  if (category) {
    resultsParams.set("category", category);
  }

  const resultsHref = `/search/results?${resultsParams.toString()}`;

  return (
    <div className="grid gap-5">
      <div className="flex items-center gap-2">
        <Link
          href={resultsHref}
          aria-label="Back to results"
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface hover:text-foreground"
        >
          <BackIcon className="size-5" />
        </Link>
        <h1 className="text-xl font-semibold tracking-tight">
          Sorting &amp; filters
        </h1>
      </div>

      <form action="/search/results" method="get" className="grid gap-6">
        <input type="hidden" name="q" value={query} />
        {type === "creators" ? (
          <input type="hidden" name="type" value={type} />
        ) : null}
        {category ? (
          <input type="hidden" name="category" value={category} />
        ) : null}

        <fieldset className="grid gap-2">
          <legend className="mb-1 text-sm font-semibold text-foreground">
            Sort by
          </legend>
          {sortOptions.map((option) => (
            <label
              key={option.value}
              className="flex cursor-pointer items-start gap-3 rounded-2xl border border-line bg-surface p-3.5 transition-colors has-checked:border-primary has-checked:bg-surface-raised"
            >
              <input
                type="radio"
                name="sort"
                value={option.value}
                defaultChecked={activeSort === option.value}
                className="mt-1 size-4 accent-[var(--color-primary)]"
              />
              <span className="grid gap-0.5">
                <span className="text-sm font-medium text-foreground">
                  {option.label}
                </span>
                <span className="text-xs leading-relaxed text-muted">
                  {option.description}
                </span>
              </span>
            </label>
          ))}
        </fieldset>

        <p className="text-xs leading-relaxed text-muted">
          Age, gender and language filters will appear once their data model is
          decided.
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" size="md">
            Apply
          </Button>
          <Link
            href={resultsHref}
            className="inline-flex min-h-11 items-center justify-center rounded-full px-5 text-sm font-medium text-muted transition-colors hover:bg-surface hover:text-foreground"
          >
            Reset
          </Link>
        </div>
      </form>
    </div>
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
