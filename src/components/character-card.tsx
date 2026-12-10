import Image from "next/image";
import Link from "next/link";
import { cn, getInitials } from "@/lib/utils";

const cardGradients = [
  "from-primary/35 via-surface to-surface-raised",
  "from-accent/25 via-surface to-primary/25",
  "from-surface-raised via-surface to-accent/30",
  "from-primary/20 via-surface-raised to-line",
] as const;

const chatCountFormatter = new Intl.NumberFormat("en", {
  notation: "compact",
  maximumFractionDigits: 1,
});

export interface CharacterCardProps {
  id: string;
  name: string;
  tagline: string;
  avatarUrl?: string | null;
  chatCount: number;
  creatorName: string;
  layout?: "grid" | "row";
}

function gradientFor(id: string): string {
  let hash = 0;

  for (const character of id) {
    hash = (hash + character.charCodeAt(0)) % cardGradients.length;
  }

  return cardGradients[hash];
}

export function CharacterCard({
  id,
  name,
  tagline,
  avatarUrl,
  chatCount,
  creatorName,
  layout = "grid",
}: CharacterCardProps) {
  if (layout === "row") {
    return (
      <Link
        href={`/characters/${id}`}
        className="group flex items-center gap-3 rounded-2xl border border-line bg-surface p-3 transition-colors hover:border-primary/50 hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <span
          className={cn(
            "relative size-16 shrink-0 overflow-hidden rounded-xl bg-linear-to-br",
            gradientFor(id),
          )}
        >
          {avatarUrl ? (
            <Image
              src={avatarUrl}
              alt=""
              fill
              sizes="64px"
              unoptimized
              className="object-cover"
            />
          ) : (
            <span
              aria-hidden="true"
              className="absolute inset-0 flex items-center justify-center text-xl font-semibold text-accent/90"
            >
              {getInitials(name)}
            </span>
          )}
        </span>

        <span className="grid min-w-0 flex-1 gap-0.5">
          <span className="flex items-center justify-between gap-2">
            <span className="truncate text-sm font-semibold text-foreground">
              {name}
            </span>
            <span className="inline-flex shrink-0 items-center gap-1 text-[0.7rem] font-medium text-accent">
              <ChatIcon className="size-3.5" />
              {chatCount > 0 ? chatCountFormatter.format(chatCount) : "New"}
            </span>
          </span>
          <span className="line-clamp-2 text-xs leading-relaxed text-muted">
            {tagline}
          </span>
          <span className="truncate text-[0.7rem] font-medium text-muted/80">
            by {creatorName}
          </span>
        </span>
      </Link>
    );
  }

  return (
    <Link
      href={`/characters/${id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-colors hover:border-primary/50 hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <div
        className={cn(
          "relative aspect-square overflow-hidden bg-linear-to-br",
          gradientFor(id),
        )}
      >
        <span
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.14),transparent_55%)]"
        />
        {avatarUrl ? (
          <Image
            src={avatarUrl}
            alt={name}
            fill
            sizes="(min-width: 640px) 280px, 45vw"
            unoptimized
            className="object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-105"
          />
        ) : (
          <span
            aria-hidden="true"
            className="absolute inset-0 flex items-center justify-center text-6xl font-semibold text-accent/90 drop-shadow-sm"
          >
            {getInitials(name)}
          </span>
        )}
        <span className="absolute inset-x-0 bottom-0 h-20 bg-linear-to-t from-surface to-transparent" />
        <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-background/70 px-2 py-1 text-[0.65rem] font-medium text-accent backdrop-blur">
          <ChatIcon className="size-3" />
          {chatCount > 0 ? chatCountFormatter.format(chatCount) : "New"}
        </span>
      </div>

      <div className="grid gap-1 p-3">
        <h3 className="truncate text-sm font-semibold text-foreground">
          {name}
        </h3>
        <p className="line-clamp-2 min-h-8 text-xs leading-relaxed text-muted">
          {tagline}
        </p>
        <p className="truncate text-[0.7rem] font-medium text-muted/80">
          by {creatorName}
        </p>
      </div>
    </Link>
  );
}

function ChatIcon({ className }: { className?: string }) {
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
      <path d="M21 11.5a8.5 8.5 0 0 1-12.3 7.6L3 21l1.6-5.1A8.5 8.5 0 1 1 21 11.5Z" />
    </svg>
  );
}
