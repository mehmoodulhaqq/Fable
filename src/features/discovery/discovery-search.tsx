import Link from "next/link";
import { ROUTES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type {
  DiscoveryCategory,
  DiscoverySort,
} from "@/server/services/discovery-service";

interface DiscoverySearchProps {
  categories: DiscoveryCategory[];
  activeCategory: string | null;
  sort: DiscoverySort;
}

function categoryHref(categoryId: string | null): string {
  return categoryId
    ? `${ROUTES.home}?category=${encodeURIComponent(categoryId)}`
    : ROUTES.home;
}

interface CategoryChipProps {
  href: string;
  label: string;
  active: boolean;
}

function CategoryChip({ href, label, active }: CategoryChipProps) {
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
}: DiscoverySearchProps) {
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
        <CategoryChip
          href={categoryHref(null)}
          label="All"
          active={!activeCategory && sort === "latest"}
        />
        <CategoryChip
          href={`${ROUTES.home}?sort=trending`}
          label="Trending"
          active={!activeCategory && sort === "trending"}
        />
        {categories.map((category) => (
          <CategoryChip
            key={category.id}
            href={categoryHref(category.id)}
            label={category.name}
            active={activeCategory === category.id}
          />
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
