
import Link from "next/link";
import { Avatar } from "@/components/avatar";

export interface CreatorCardProps {
  id: string;
  displayName: string;
  username?: string | null;
  description?: string | null;
  avatarUrl?: string | null;
}

export function CreatorCard({
  id,
  displayName,
  username,
  description,
  avatarUrl,
}: CreatorCardProps) {
  return (
    <Link
      href={`/profile/${id}`}
      className="group relative flex min-w-0 items-center gap-4 overflow-hidden rounded-2xl border border-border/70 bg-surface p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:bg-surface-raised hover:shadow-lg hover:shadow-black/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      {/* Subtle decorative background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 -top-10 size-32 rounded-full bg-primary/[0.06] blur-2xl transition-all duration-500 group-hover:bg-primary/[0.12]"
      />

      {/* Creator avatar */}
      <div className="relative shrink-0">
        <div className="rounded-full p-[3px] ring-1 ring-border transition-all duration-300 group-hover:ring-primary/50">
          <Avatar
            src={avatarUrl}
            alt={displayName || "Creator"}
            size="xl"
          />
        </div>
      </div>

      {/* Creator information */}
      <div className="relative min-w-0 flex-1">
        <div className="flex min-w-0 items-center gap-2">
          <h2 className="truncate text-base font-bold tracking-tight text-foreground transition-colors group-hover:text-primary">
            {displayName || "Unnamed creator"}
          </h2>

          <svg
            viewBox="0 0 24 24"
            fill="none"
            className="size-4 shrink-0 text-primary/70"
            aria-label="Creator profile"
          >
            <path
              d="M12 2.5 14.8 4l3.2-.1.9 3.1 2.4 2.1-1 3 1 3-2.4 2.1-.9 3.1-3.2-.1-2.8 1.5-2.8-1.5-3.2.1-.9-3.1L2.7 15l1-3-1-3 2.4-2.1.9-3.1 3.2.1L12 2.5Z"
              fill="currentColor"
              opacity=".15"
            />
            <path
              d="m8.5 12 2.2 2.2 4.8-4.8"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        {username ? (
          <p className="mt-0.5 truncate text-xs font-medium text-primary/80">
            @{username}
          </p>
        ) : null}

        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">
          {description || "A creator on Fable."}
        </p>
      </div>

      {/* Profile navigation indicator */}
      <div className="relative flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-raised text-muted transition-all duration-300 group-hover:bg-primary group-hover:text-primary-foreground">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="size-4 transition-transform duration-300 group-hover:translate-x-0.5"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M5 12h14M12 5l7 7-7 7" />
        </svg>
      </div>
    </Link>
  );
}
