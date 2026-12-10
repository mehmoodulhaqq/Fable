
import type { Metadata } from "next";

import { SignInPrompt } from "@/features/auth/sign-in-prompt";
import { GroupWorkflow } from "@/features/groups/group-workflow";
import { getCurrentUser } from "@/server/security/authorization";

export const instant = false;

export const metadata: Metadata = {
  title: "Create group",
};

export default async function NewGroupPage() {
  const user = await getCurrentUser().catch(() => null);

  if (!user) {
    return (
      <SignInPrompt
        title="Create a group"
        description="Groups are shared conversations that live in your account. Sign in with Google to create one — your guest chats move with you too."
      />
    );
  }

  return (
    <main className="relative mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:py-12">
      <div className="pointer-events-none absolute left-1/2 top-0 -z-10 h-72 w-72 -translate-x-1/2 rounded-full bg-primary/10 blur-[120px]" />
      <GroupWorkflow />
    </main>
  );
}
