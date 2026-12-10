import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/feedback-states";
import { ROUTES } from "@/lib/constants";
import { getCurrentUser } from "@/server/security/authorization";
import { getMyProfile } from "@/server/services/social-service";

export const instant = false;

export const metadata: Metadata = {
  title: "Connections",
};

export default async function ConnectionsPage() {
  const user = await getCurrentUser().catch(() => null);

  if (!user) {
    return (
      <EmptyState
        title="Sign in to view connections"
        description="Your connections are available once you are signed in."
        action={
          <Link
            href={ROUTES.home}
            className="inline-flex min-h-10 items-center rounded-full bg-primary px-4 text-sm font-medium text-primary-contrast transition-colors hover:bg-primary/90"
          >
            Back to Home
          </Link>
        }
      />
    );
  }

  const profile = await getMyProfile();

  if (!profile) {
    return (
      <EmptyState
        title="Profile not found"
        description="Your profile could not be loaded."
      />
    );
  }

  return (
    <div className="grid gap-5">
      <div className="grid gap-0.5">
        <h1 className="text-2xl font-semibold tracking-tight">Connections</h1>
        <p className="text-sm text-muted">
          Your followers and following.
        </p>
      </div>

      <div className="grid gap-2.5">
        <div>
          <h3 className="text-sm font-medium text-foreground">Followers</h3>
          <p className="text-xs text-muted">{profile.profile.followersCount}</p>
        </div>
        <div>
          <h3 className="text-sm font-medium text-foreground">Following</h3>
          <p className="text-xs text-muted">{profile.profile.followingCount}</p>
        </div>
      </div>
    </div>
  );
}
