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
      className="group flex items-center gap-3 rounded-2xl border border-line bg-surface p-3 transition-colors hover:border-primary/50 hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <Avatar src={avatarUrl} alt={displayName} size="lg" />
      <span className="grid min-w-0 flex-1 gap-0.5">
        <span className="truncate text-sm font-semibold text-foreground">
          {displayName || "Unnamed creator"}
        </span>
        {username ? (
          <span className="truncate text-xs font-medium text-accent">
            @{username}
          </span>
        ) : null}
        <span className="line-clamp-2 text-xs leading-relaxed text-muted">
          {description || "A creator on Fable."}
        </span>
      </span>
    </Link>
  );
}
