import type { Metadata } from "next";
import { notFound } from "next/navigation";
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
