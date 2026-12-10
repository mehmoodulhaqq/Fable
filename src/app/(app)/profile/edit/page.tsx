
import type { Metadata } from "next";

import { EmptyState } from "@/components/feedback-states";
import { GuestProfileView } from "@/features/profile/guest-profile";
import { ProfileEdit } from "@/features/profile/profile-edit";
import { getCurrentUser } from "@/server/security/authorization";
import { getMyProfile } from "@/server/services/social-service";

export const instant = false;

export const metadata: Metadata = {
  title: "Edit Profile",
};

export default async function EditProfilePage() {
  const user = await getCurrentUser().catch(() => null);

  if (!user) {
    return <GuestProfileView />;
  }

  const profile = await getMyProfile();

  if (!profile) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 lg:py-12">
        <EmptyState
          title="Profile not found"
          description="Your profile could not be loaded. Please try again."
        />
      </div>
    );
  }

  return (
    <main className="relative mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 lg:py-12">
      <div className="pointer-events-none absolute left-1/2 top-0 -z-10 h-72 w-72 -translate-x-1/2 rounded-full bg-primary/10 blur-[120px]" />

      <div className="mb-8">
        <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-primary">
          <span className="h-1.5 w-1.5 rounded-full bg-primary shadow-[0_0_10px_var(--color-primary)]" />
          Personal space
        </div>

        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Edit your profile
        </h1>

        <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
          Make your Fable identity yours. Update your picture, name, username,
          and description.
        </p>
      </div>

      <div className="rounded-3xl border border-border/70 bg-surface/80 p-4 shadow-xl shadow-black/10 backdrop-blur-xl sm:p-7">
        <ProfileEdit
          displayName={profile.profile.displayName}
          username={profile.profile.username}
          description={profile.profile.description}
          avatarUrl={profile.profile.avatarUrl}
        />
      </div>
    </main>
  );
}
