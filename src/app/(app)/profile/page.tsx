
import type { Metadata } from "next";
import Link from "next/link";

import { Avatar } from "@/components/avatar";
import { EmptyState } from "@/components/feedback-states";
import { GuestProfileView } from "@/features/profile/guest-profile";
import { ProfileSocial } from "@/features/profile/profile-social";
import { ROUTES } from "@/lib/constants";
import { getCurrentUser } from "@/server/security/authorization";
import { getMyProfile } from "@/server/services/social-service";
import { getMyCharactersCount } from "@/server/services/my-characters-service";

export const instant = false;

export const metadata: Metadata = {
  title: "Profile",
};

export default async function OwnProfilePage() {
  const user = await getCurrentUser().catch(() => null);

  if (!user) {
    return <GuestProfileView />;
  }

  const [profile, charactersCount] = await Promise.all([
    getMyProfile(),
    getMyCharactersCount(user.id),
  ]);

  if (!profile) {
    return (
      <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 lg:py-12">
        <EmptyState
          title="Profile not found"
          description="Your profile could not be loaded. Please try again."
        />
      </main>
    );
  }

  const displayName = profile.profile.displayName || "Your profile";

  const stats = [
    {
      label: "Followers",
      value: profile.profile.followersCount,
    },
    {
      label: "Following",
      value: profile.profile.followingCount,
    },
    {
      label: "Characters",
      value: charactersCount,
    },
  ];

  const navigation = [
    {
      label: "Settings",
      description: "Personalize your experience",
      href: ROUTES.settings,
      icon: "⚙",
    },
    {
      label: "My chats",
      description: "Continue your conversations",
      href: "/chats",
      icon: "✧",
    },
    {
      label: "Connections",
      description: "Explore your social activity",
      href: "/profile/connections",
      icon: "◎",
    },
    {
      label: "Create character",
      description: "Bring a new character to life",
      href: "/characters/new",
      icon: "＋",
    },
    {
      label: "My Characters",
      description: "View and manage your characters",
      href: "/characters/my",
      icon: "♙",
    },
  ];

  return (
    <main className="relative mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 lg:py-12">
      <div className="pointer-events-none absolute left-1/2 top-0 -z-10 h-80 w-80 -translate-x-1/2 rounded-full bg-primary/10 blur-[130px]" />

      <header className="mb-8">
        <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-primary">
          <span className="h-1.5 w-1.5 rounded-full bg-primary" />
          Your space
        </div>

        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          My profile
        </h1>

        <p className="mt-2 text-sm text-muted sm:text-base">
          Your identity and activity across Fable.
        </p>
      </header>

      <div className="grid gap-5">
        <section className="overflow-hidden rounded-3xl border border-border/70 bg-surface/80 shadow-xl shadow-black/10 backdrop-blur-xl">
          <div className="relative h-28 overflow-hidden bg-linear-to-br from-primary/25 via-surface-raised to-accent/15 sm:h-40">
            <div className="absolute -right-12 -top-24 h-64 w-64 rounded-full border border-white/10" />
            <div className="absolute -right-4 -top-16 h-48 w-48 rounded-full border border-white/10" />
            <div className="absolute -bottom-20 left-1/4 h-40 w-40 rounded-full bg-primary/20 blur-3xl" />
          </div>

          <div className="relative z-10 px-5 pb-6 sm:px-8 sm:pb-8">
            <div className="relative -mt-12 flex min-w-0 flex-col gap-4 sm:-mt-14 sm:flex-row sm:items-end sm:gap-5">
              <div className="w-fit rounded-full border-4 border-surface bg-surface shadow-xl">
                <Avatar
                  src={profile.profile.avatarUrl}
                  alt={displayName}
                  size="xl"
                />
              </div>

              <div className="min-w-0 pb-1">
                <h2 className="break-words text-2xl font-bold tracking-tight sm:text-3xl">
                  {displayName}
                </h2>

                <p className="mt-1 truncate text-sm text-muted">
                  {profile.profile.username
                    ? `@${profile.profile.username}`
                    : "No username set"}
                </p>
              </div>
            </div>

            {profile.profile.description ? (
              <p className="mt-6 max-w-2xl whitespace-pre-wrap text-sm leading-7 text-muted sm:text-base">
                {profile.profile.description}
              </p>
            ) : (
              <p className="mt-6 text-sm italic text-muted">
                You haven&apos;t added a profile description yet.
              </p>
            )}

            <div className="mt-7 grid grid-cols-2 gap-3 border-t border-border/70 pt-6 sm:grid-cols-3">
              {stats.map((stat) => (
                <div
                  key={stat.label}
                  className="min-w-0 rounded-2xl border border-border/60 bg-surface-raised/60 p-3 sm:p-4"
                >
                  <p className="text-2xl font-bold tabular-nums sm:text-3xl">
                    {stat.value}
                  </p>
                  <p className="mt-1 whitespace-nowrap text-xs font-medium text-muted">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-6 border-t border-border/70 pt-6">
              <ProfileSocial
                profile={{
                  displayName,
                  username: profile.profile.username,
                  description: profile.profile.description,
                  avatarUrl: profile.profile.avatarUrl,
                  followersCount: profile.profile.followersCount,
                  followingCount: profile.profile.followingCount,
                  isOwner: true,
                }}
                isGuest={false}
              />
            </div>
          </div>
        </section>

        <section>
          <div className="mb-4">
            <h2 className="text-lg font-semibold tracking-tight">
              Quick access
            </h2>
            <p className="mt-1 text-sm text-muted">
              Manage your account and explore Fable.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {navigation.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="group flex min-w-0 items-center gap-4 rounded-2xl border border-border/70 bg-surface/70 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:bg-surface-raised/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-xl text-primary transition-colors group-hover:bg-primary/15">
                  {item.icon}
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">
                    {item.label}
                  </span>
                  <span className="mt-1 block text-xs leading-relaxed text-muted">
                    {item.description}
                  </span>
                </span>

                <span
                  aria-hidden="true"
                  className="shrink-0 text-muted transition-transform group-hover:translate-x-1 group-hover:text-primary"
                >
                  →
                </span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
