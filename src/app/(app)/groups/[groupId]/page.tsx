import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EmptyState } from "@/components/feedback-states";
import { ROUTES } from "@/lib/constants";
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
      <EmptyState
        title="Sign in to view this group"
        description="Groups are available to signed-in users."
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

  const group = await getGroup(user.id, groupId);

  if (!group) {
    notFound();
  }

  const members = await listGroupMembers(user.id, groupId);

  return (
    <div className="grid gap-5">
      <div className="grid gap-0.5">
        <h1 className="text-2xl font-semibold tracking-tight">{group.name}</h1>
        {group.description ? (
          <p className="text-sm text-muted">{group.description}</p>
        ) : null}
      </div>

      <section aria-labelledby="group-members-heading" className="grid gap-2">
        <h2 id="group-members-heading" className="text-sm font-semibold text-foreground">
          Members
        </h2>
        <ul className="grid gap-2">
          {members.map((member) => (
            <li
              key={member.userId}
              className="rounded-2xl border border-line bg-surface p-3.5 text-sm"
            >
              {member.name}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
