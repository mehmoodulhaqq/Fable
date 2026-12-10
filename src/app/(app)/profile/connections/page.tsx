
import type { Metadata } from "next";

import { EmptyState } from "@/components/feedback-states";
import { SignInPrompt } from "@/features/auth/sign-in-prompt";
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
      <SignInPrompt
        title="Connections"
        description="Followers and following live with your account. Sign in with Google to see them — your guest chats move with you too."
      />
    );
  }

  const profile = await getMyProfile();

  if (!profile) {
    return (
      <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 lg:py-12">
        <EmptyState
          title="Profile not found"
          description="Your profile could not be loaded."
        />
      </main>
    );
  }

  const stats = [
    {
      title: "Followers",
      count: profile.profile.followersCount,
      description: "People who follow your profile",
      icon: (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="h-6 w-6"
          aria-hidden="true"
        >
          <path
            d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM20 8v6m3-3h-6"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ),
    },
    {
      title: "Following",
      count: profile.profile.followingCount,
      description: "People you follow",
      icon: (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="h-6 w-6"
          aria-hidden="true"
        >
          <path
            d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM19 8v6m3-3h-6"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ),
    },
  ];

  return (
    <main className="relative mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 lg:py-12">
      <div className="pointer-events-none absolute left-1/2 top-0 -z-10 h-72 w-72 -translate-x-1/2 rounded-full bg-primary/10 blur-[120px]" />

      <header className="mb-8">
        <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-primary">
          <span className="h-1.5 w-1.5 rounded-full bg-primary" />
          Your community
        </div>

        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Connections
        </h1>

        <p className="mt-2 text-sm leading-relaxed text-muted sm:text-base">
          Keep track of the people connected to your Fable journey.
        </p>
      </header>

      <section
        aria-label="Connection statistics"
        className="grid gap-4 sm:grid-cols-2"
      >
        {stats.map((stat) => (
          <article
            key={stat.title}
            className="group relative overflow-hidden rounded-3xl border border-border/70 bg-surface/80 p-5 shadow-lg shadow-black/5 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-xl hover:shadow-primary/5 sm:p-7"
          >
            <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-primary/10 blur-3xl transition-opacity group-hover:opacity-100" />

            <div className="relative flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-muted">
                  {stat.title}
                </p>

                <p className="mt-4 text-4xl font-bold tracking-tight tabular-nums sm:text-5xl">
                  {stat.count}
                </p>

                <p className="mt-2 text-xs text-muted sm:text-sm">
                  {stat.description}
                </p>
              </div>

              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10 text-primary">
                {stat.icon}
              </div>
            </div>
          </article>
        ))}
      </section>

      <div className="mt-6 rounded-2xl border border-border/60 bg-surface/50 px-5 py-4">
        <p className="text-sm leading-relaxed text-muted">
          Your connections help make Fable a more social place. Visit profiles
          to discover the people behind your favorite characters.
        </p>
      </div>
    </main>
  );
}
