import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/feedback-states";
import { ROUTES } from "@/lib/constants";
import { getCurrentUser } from "@/server/security/authorization";
import { getMyProfile } from "@/server/services/social-service";
import { ProfileSocial } from "@/features/profile/profile-social";
import { GuestProfileView } from "@/features/profile/guest-profile";

export const instant = false;

export const metadata: Metadata = {
  title: "Profile",
};

export default async function OwnProfilePage() {
  const user = await getCurrentUser().catch(() => null);

  if (!user) {
    return <GuestProfileView />;
  }

  const profile = await getMyProfile();

  if (!profile) {
    return (
      <section className="mx-auto max-w-md p-6 sm:p-8">
        <EmptyState
          title="Profile not found"
          description="Your profile could not be loaded. Please try again."
        />
      </section>
    );
  }

  return (
    <section className="mx-auto w-full max-w-2xl p-4 sm:p-6 lg:p-8">
      <div className="grid gap-4 rounded-lg border border-border bg-surface p-5 sm:p-6">
        <h1 className="text-2xl font-semibold tracking-tight">My Profile</h1>
        <p className="text-sm text-muted">
          {profile.profile.displayName} · {profile.profile.username ?? "No username"}
        </p>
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
          isGuest={false}
          onEdit={() => undefined}
          onShare={() => undefined}
        />
        <div className="flex flex-wrap gap-3 text-sm text-muted">
          <Link href={ROUTES.settings} className="hover:text-foreground">
            Settings
          </Link>
          <Link href="/chats" className="hover:text-foreground">
            My chats
          </Link>
        </div>
      </div>
    </section>
  );
}
