import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/feedback-states";
import { ROUTES } from "@/lib/constants";
import { getCurrentUser } from "@/server/security/authorization";
import { getMyProfile } from "@/server/services/social-service";

export const instant = false;

export const metadata: Metadata = {
  title: "Edit Profile",
};

export default async function EditProfilePage() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <EmptyState
        title="Sign in to edit profile"
        description="Edit your profile once you are signed in."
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

  // Edit functionality not yet implemented - just display current values
  return (
    <div className="grid gap-5">
      <div className="grid gap-0.5">
        <h1 className="text-2xl font-semibold tracking-tight">Edit Profile</h1>
      </div>

      <div className="grid gap-5">
        <p>Display name: {profile.profile.displayName}</p>
        <p>Description: {profile.profile.description ?? "—"}</p>
        <p>Followers: {profile.profile.followersCount}</p>
        <p>Following: {profile.profile.followingCount}</p>
      </div>
    </div>
  );
}
