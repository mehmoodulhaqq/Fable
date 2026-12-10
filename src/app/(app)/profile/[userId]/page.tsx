import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/feedback-states";
import { ROUTES } from "@/lib/constants";
import { getCurrentUser } from "@/server/security/authorization";
import { getPublicProfile } from "@/server/services/social-service";

export const instant = false;

export const metadata: Metadata = {
  title: "Profile",
};

export default async function UserProfilePage({
  params,
}: {
  params: { userId: string };
}) {
  const { userId } = params;
  const currentUser = await getCurrentUser().catch(() => null);

  if (!currentUser) {
    return (
      <EmptyState
        title="Sign in to view profiles"
        description="Profiles are available to signed-in users."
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

  const profile = await getPublicProfile(userId);

  if (!profile) {
    return (
      <EmptyState
        title="Profile not found"
        description="The requested profile does not exist."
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

  const isCurrentUser = currentUser.id === profile.profile.id;

  return (
    <div className="grid gap-5">
      <div className="grid gap-0.5">
        <h1 className="text-2xl font-semibold tracking-tight">
          {profile.profile.displayName}
        </h1>
        {profile.profile.username ? (
          <span className="text-sm text-muted">@{profile.profile.username}</span>
        ) : null}
      </div>

      <p className="text-sm text-muted">
        Followers: {profile.profile.followersCount}. Following: {" "}{profile.profile.followingCount}.
      </p>
    </div>
  );
}
