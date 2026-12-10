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

  const profile = await getPublicProfile(userId);

  if (!profile) {
    return (
      <section className="mx-auto max-w-md p-6 sm:p-8">
        <EmptyState
          title="Profile not found"
          description="The requested profile does not exist."
          action={
            <Link
              href={ROUTES.home}
              className="inline-flex min-h-10 items-center rounded-full border border-primary px-4 text-sm font-medium text-primary transition-colors hover:bg-primary/10"
            >
              Back to Home
            </Link>
          }
        />
      </section>
    );
  }

  const isCurrentUser = currentUser?.id === profile.profile.id;

  return (
    <section className="mx-auto w-full max-w-2xl p-4 sm:p-6 lg:p-8">
      <div className="grid gap-4 rounded-lg border border-border bg-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-4">
          <span className="flex size-16 items-center justify-center rounded-full bg-linear-to-br from-primary to-accent text-2xl font-semibold text-primary-contrast">
            {profile.profile.displayName.charAt(0).toUpperCase() || "?"}
          </span>
          <div className="grid gap-0.5">
            <h1 className="text-2xl font-semibold tracking-tight">
              {profile.profile.displayName}
            </h1>
            {profile.profile.username ? (
              <span className="text-sm text-muted">@{profile.profile.username}</span>
            ) : null}
          </div>
        </div>

        {profile.profile.description ? (
          <p className="text-sm leading-relaxed text-muted">
            {profile.profile.description}
          </p>
        ) : null}

        <p className="text-sm text-muted">
          Followers: {profile.profile.followersCount}. Following:{" "}
          {profile.profile.followingCount}.
        </p>

        {isCurrentUser ? (
          <Link
            href="/profile"
            className="text-sm font-medium text-primary hover:underline"
          >
            Edit your profile
          </Link>
        ) : null}
      </div>
    </section>
  );
}
