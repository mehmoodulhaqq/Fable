import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/feedback-states";
import { ROUTES } from "@/lib/constants";
import { getCurrentUser } from "@/server/security/authorization";
import { getMyProfile } from "@/server/services/social-service";
import { ProfileSocial } from "@/features/profile/profile-social";
import { Button, TextField, TextArea } from "@/components/form-controls";

export const instant = false;

export const metadata: Metadata = {
  title: "Profile",
};

export default async function OwnProfilePage() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <EmptyState
        title="Sign in to view your profile"
        description="Your profile is available once you are signed in."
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

  const profile = await getMyProfile();

  if (!profile) {
    return (
      <EmptyState
        title="Profile not found"
        description="Your profile could not be loaded. Please try again."
      />
    );
  }

  // For now, just display the profile without edit functionality.
  // A full implementation would include an edit form and follow/unfollow actions.
  return (
    <div className="grid gap-5">
      <div className="grid gap-0.5">
        <h1 className="text-2xl font-semibold tracking-tight">My Profile</h1>
        <ProfileSocial
          profile={{
            displayName: profile.profile.displayName,
            username: profile.profile.username,
            description: profile.profile.description,
            avatarUrl: profile.profile.avatarUrl,
            followersCount: profile.profile.followersCount,
            followingCount: profile.profile.followingCount,
            isOwner: true,
          }}
          onEdit={() => alert("Edit not implemented yet.")}
          onShare={() => alert("Share not implemented yet.")}
        />
      </div>

      <p className="text-sm text-muted">
        Followers: {profile.profile.followersCount}. Following: {" "}{profile.profile.followingCount}.
      </p>
    </div>
  );
}
