import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Avatar } from "@/components/avatar";
import { EmptyState } from "@/components/feedback-states";
import { SignInPrompt } from "@/features/auth/sign-in-prompt";
import { getCurrentUser } from "@/server/security/authorization";
import { getGroup, listGroupMembers } from "@/server/services/group-service";

export const instant = false;
export const metadata: Metadata = { title: "Group" };

export default async function GroupPage({ params }: PageProps<"/groups/[groupId]">) {
  const { groupId } = await params;
  const user = await getCurrentUser().catch(() => null);
  if (!user) return <SignInPrompt title="Group chat" description="Groups live in your account. Sign in with Google to join or create one — your guest chats move with you too." />;

  const group = await getGroup(user.id, groupId);
  if (!group) notFound();
  const members = await listGroupMembers(user.id, groupId);

  return (
    <section className="mx-auto grid max-w-3xl gap-5 rounded-2xl border border-border bg-surface p-4 sm:p-6">
      <header className="flex min-w-0 items-center gap-3"><Avatar alt={group.name} size="lg" /><div className="min-w-0"><h1 className="truncate text-balance text-2xl font-semibold tracking-tight">{group.name}</h1><p className="mt-1 text-sm font-medium text-primary">Group owner</p>{group.description ? <p className="mt-1 line-clamp-3 text-pretty text-sm leading-relaxed text-muted">{group.description}</p> : null}</div></header>
      <section aria-labelledby="group-members-heading" className="grid gap-3"><div className="flex items-center justify-between"><h2 id="group-members-heading" className="text-sm font-semibold text-foreground">Members</h2><span className="text-sm text-muted">{members.length}</span></div>{members.length === 0 ? <EmptyState title="No members yet" description="No characters have been added to this group." /> : <ul className="grid gap-2">{members.map((member) => <li key={member.userId} className="flex min-w-0 items-center gap-3 rounded-xl border border-line bg-background/30 p-3 text-sm"><Avatar src={member.avatarUrl} alt="" size="sm" /><span className="truncate font-medium text-foreground">{member.name || "Member"}</span></li>)}</ul>}</section>
    </section>
  );
}
