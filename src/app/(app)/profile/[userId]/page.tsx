
import type { Metadata } from "next";
import Link from "next/link";

import { Avatar } from "@/components/avatar";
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
}: PageProps<"/profile/[userId]">) {
  const { userId } = await params;
  const currentUser = await getCurrentUser().catch(() => null);

  const profile = await getPublicProfile(userId);

  if (!profile) {
    return (
      <main className="mx-auto flex min-h-[60vh] w-full max-w-3xl items-center justify-center px-4 py-12">
        <EmptyState
          title="Profile not found"
          description="The requested profile does not exist."
          action={
            <Link
              href={ROUTES.home}
              className="inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-contrast shadow-lg shadow-primary/20 transition-all hover:-translate-y-0.5 hover:shadow-primary/30"
            >
              Back to Home
            </Link>
          }
        />
      </main>
    );
  }

  const isCurrentUser = currentUser?.id === profile.profile.id;

  return (
    <main className="relative mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 lg:py-12">
      <div className="pointer-events-none absolute left-1/2 top-0 -z-10 h-80 w-80 -translate-x-1/2 rounded-full bg-primary/10 blur-[130px]" />

      <section className="overflow-hidden rounded-3xl border border-border/70 bg-surface/80 shadow-2xl shadow-black/10 backdrop-blur-xl">
        <div className="relative h-32 overflow-hidden bg-linear-to-br from-primary/25 via-surface-raised to-accent/15 sm:h-44">
          <div className="absolute -right-12 -top-24 h-64 w-64 rounded-full border border-white/10" />
          <div className="absolute -right-4 -top-16 h-48 w-48 rounded-full border border-white/10" />
          <div className="absolute -bottom-20 left-1/4 h-40 w-40 rounded-full bg-primary/20 blur-3xl" />
        </div>

        <div className="relative px-5 pb-7 sm:px-8 sm:pb-9">
          <div className="-mt-14 flex flex-col gap-5 sm:-mt-16 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-end">
              <div className="w-fit rounded-full border-4 border-surface bg-surface shadow-xl">
                <Avatar
                  src={profile.profile.avatarUrl}
                  alt={profile.profile.displayName || "Profile"}
                  size="xl"
                />
              </div>

              <div className="min-w-0 pb-1">
                <h1 className="break-words text-2xl font-bold tracking-tight sm:text-3xl">
                  {profile.profile.displayName || "Unnamed profile"}
                </h1>

                {profile.profile.username ? (
                  <p className="mt-1 truncate text-sm text-muted">
                    @{profile.profile.username}
                  </p>
                ) : null}
              </div>
            </div>

            {isCurrentUser ? (
              <Link
                href="/profile"
                className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-full border border-primary/40 bg-primary/10 px-5 text-sm font-semibold text-primary transition-all hover:border-primary hover:bg-primary/15"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  className="h-4 w-4"
                >
                  <path
                    d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                Edit profile
              </Link>
            ) : null}
          </div>

          {profile.profile.description ? (
            <p className="mt-7 max-w-2xl whitespace-pre-wrap text-sm leading-7 text-muted sm:text-base">
              {profile.profile.description}
            </p>
          ) : (
            <p className="mt-7 text-sm italic text-muted">
              No profile description yet.
            </p>
          )}

          <div className="mt-8 grid grid-cols-2 gap-3 border-t border-border/70 pt-6">
            <div className="rounded-2xl border border-border/60 bg-surface-raised/60 p-4">
              <p className="text-2xl font-bold tabular-nums">
                {profile.profile.followersCount}
              </p>
              <p className="mt-1 text-xs font-medium text-muted">
                Followers
              </p>
            </div>

            <div className="rounded-2xl border border-border/60 bg-surface-raised/60 p-4">
              <p className="text-2xl font-bold tabular-nums">
                {profile.profile.followingCount}
              </p>
              <p className="mt-1 text-xs font-medium text-muted">
                Following
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
