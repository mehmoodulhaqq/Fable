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
      <EmptyState
        title="Profile not found"
        description="Your profile could not be loaded."
      />
    );
  }

  return (
    <div className="grid gap-5">
      <div className="grid gap-0.5">
        <h1 className="text-2xl font-semibold tracking-tight">Connections</h1>
        <p className="text-sm text-muted">
          Your followers and following.
        </p>
      </div>

      <div className="grid gap-2.5">
        <div>
          <h3 className="text-sm font-medium text-foreground">Followers</h3>
          <p className="text-xs text-muted">{profile.profile.followersCount}</p>
        </div>
        <div>
          <h3 className="text-sm font-medium text-foreground">Following</h3>
          <p className="text-xs text-muted">{profile.profile.followingCount}</p>
        </div>
      </div>
    </div>
  );
}
