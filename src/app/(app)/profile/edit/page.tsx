import type { Metadata } from "next";

import { EmptyState } from "@/components/feedback-states";
import { GuestProfileView } from "@/features/profile/guest-profile";
import { ProfileEdit } from "@/features/profile/profile-edit";
import { getCurrentUser } from "@/server/security/authorization";
import { getMyProfile } from "@/server/services/social-service";

export const instant = false;
export const metadata: Metadata = { title: "Edit Profile" };

export default async function EditProfilePage() {
  const user = await getCurrentUser().catch(() => null);
  if (!user) return <GuestProfileView />;

  const profile = await getMyProfile();
  if (!profile) return <EmptyState title="Profile not found" description="Your profile could not be loaded. Please try again." />;

  return (
    <div className="grid gap-5"><header><h1 className="text-2xl font-semibold tracking-tight">Edit Profile</h1><p className="mt-1 text-sm text-muted">Update your picture, name, username, and description.</p></header><ProfileEdit displayName={profile.profile.displayName} username={profile.profile.username} description={profile.profile.description} avatarUrl={profile.profile.avatarUrl} /></div>
  );
}
