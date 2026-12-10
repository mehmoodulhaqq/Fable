import type { Metadata } from "next";
import { SignInPrompt } from "@/features/auth/sign-in-prompt";
import { getCurrentUser } from "@/server/security/authorization";
import { GroupWorkflow } from "@/features/groups/group-workflow";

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

  return <GroupWorkflow />;
}
