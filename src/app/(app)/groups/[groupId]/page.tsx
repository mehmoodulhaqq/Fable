
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Avatar } from "@/components/avatar";
import { EmptyState } from "@/components/feedback-states";
import { SignInPrompt } from "@/features/auth/sign-in-prompt";
import { getCurrentUser } from "@/server/security/authorization";
import { getGroup, listGroupMembers } from "@/server/services/group-service";

export const instant = false;

export const metadata: Metadata = {
  title: "Group",
};

export default async function GroupPage({
  params,
}: PageProps<"/groups/[groupId]">) {
  const { groupId } = await params;
  const user = await getCurrentUser().catch(() => null);

  if (!user) {
    return (
      <SignInPrompt
        title="Group chat"
        description="Groups live in your account. Sign in with Google to join or create one — your guest chats move with you too."
      />
    );
  }

  const group = await getGroup(user.id, groupId);

  if (!group) {
    notFound();
  }

  const members = await listGroupMembers(user.id, groupId);

  return (
    <main className="relative mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 lg:py-12">
      <div className="pointer-events-none absolute left-1/2 top-0 -z-10 h-72 w-72 -translate-x-1/2 rounded-full bg-primary/10 blur-[120px]" />

      <div className="grid gap-6">
        {/* Group header */}
        <section className="relative overflow-hidden rounded-3xl border border-border/70 bg-surface/80 p-5 shadow-xl shadow-black/10 backdrop-blur-xl sm:p-8">
          <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-primary/10 blur-3xl" />

          <div className="relative flex min-w-0 flex-col gap-5 sm:flex-row sm:items-start">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10 text-primary shadow-lg shadow-primary/5">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="h-8 w-8"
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
            </div>

            <div className="min-w-0 flex-1">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-primary">
                  Group space
                </span>
                <span className="text-xs text-muted">
                  {members.length} {members.length === 1 ? "member" : "members"}
                </span>
              </div>

              <h1 className="break-words text-2xl font-bold tracking-tight sm:text-3xl">
                {group.name}
              </h1>

              {group.description ? (
                <p className="mt-3 max-w-2xl whitespace-pre-wrap text-sm leading-7 text-muted sm:text-base">
                  {group.description}
                </p>
              ) : (
                <p className="mt-3 text-sm italic text-muted">
                  No group description added.
                </p>
              )}

              <div className="mt-5 inline-flex items-center gap-2 text-xs font-medium text-primary">
                <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                Group owner
              </div>
            </div>
          </div>
        </section>

        {/* Members */}
        <section
          aria-labelledby="group-members-heading"
          className="rounded-3xl border border-border/70 bg-surface/70 p-5 shadow-lg shadow-black/5 backdrop-blur-sm sm:p-7"
        >
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2
                id="group-members-heading"
                className="text-lg font-bold tracking-tight sm:text-xl"
              >
                Members
              </h2>
              <p className="mt-1 text-sm text-muted">
                People and characters in this group.
              </p>
            </div>

            <span className="flex h-10 min-w-10 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 px-3 text-sm font-bold tabular-nums text-primary">
              {members.length}
            </span>
          </div>

          {members.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-background/30 px-4 py-8">
              <EmptyState
                title="No members yet"
                description="No characters have been added to this group."
              />
            </div>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {members.map((member) => (
                <li
                  key={member.userId}
                  className="flex min-w-0 items-center gap-3 rounded-2xl border border-border/70 bg-background/40 p-3 transition-colors hover:border-primary/30 hover:bg-surface-raised/70"
                >
                  <Avatar
                    src={member.avatarUrl}
                    alt={member.name || "Member"}
                    size="md"
                  />

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">
                      {member.name || "Member"}
                    </p>
                    <p className="mt-0.5 text-xs text-muted">
                      Group member
                    </p>
                  </div>

                  <span
                    aria-hidden="true"
                    className="h-2 w-2 shrink-0 rounded-full bg-primary/70"
                  />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
