import type { Metadata } from "next";
import Link from "next/link";

import { Avatar } from "@/components/avatar";
import { EmptyState } from "@/components/feedback-states";
import { GuestProfileView } from "@/features/profile/guest-profile";
import { ProfileSocial } from "@/features/profile/profile-social";
import { ROUTES } from "@/lib/constants";
import { getCurrentUser } from "@/server/security/authorization";
import { getMyProfile } from "@/server/services/social-service";

export const instant = false;
export const metadata: Metadata = { title: "Profile" };

export default async function OwnProfilePage() {
  const user = await getCurrentUser().catch(() => null);
  if (!user) return <GuestProfileView />;

  const profile = await getMyProfile();
  if (!profile) return <section className="mx-auto max-w-md p-6 sm:p-8"><EmptyState title="Profile not found" description="Your profile could not be loaded. Please try again." /></section>;

  const displayName = profile.profile.displayName || "Your profile";
  return (
    <section className="mx-auto w-full max-w-3xl p-4 sm:p-6 lg:p-8">
      <div className="grid gap-5 rounded-2xl border border-border bg-surface p-4 sm:p-6"><header className="flex min-w-0 items-center gap-4"><Avatar src={profile.profile.avatarUrl} alt={displayName} size="xl" /><div className="min-w-0"><h1 className="truncate text-balance text-2xl font-semibold tracking-tight">{displayName}</h1><p className="mt-1 truncate text-sm text-muted">{profile.profile.username ? `@${profile.profile.username}` : "No username"}</p>{profile.profile.description ? <p className="mt-2 line-clamp-3 text-pretty text-sm leading-relaxed text-muted">{profile.profile.description}</p> : null}<p className="mt-2 text-sm text-muted">{profile.profile.followersCount} followers · {profile.profile.followingCount} following</p></div></header><ProfileSocial profile={{ displayName, username: profile.profile.username, description: profile.profile.description, avatarUrl: profile.profile.avatarUrl, followersCount: profile.profile.followersCount, followingCount: profile.profile.followingCount, isOwner: true }} isGuest={false} /><div className="flex flex-wrap gap-3 border-t border-line pt-4 text-sm text-muted"><Link href={ROUTES.settings} className="inline-flex min-h-9 items-center rounded-full px-3 hover:bg-background hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">Settings</Link><Link href="/chats" className="inline-flex min-h-9 items-center rounded-full px-3 hover:bg-background hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">My chats</Link><Link href="/profile/connections" className="inline-flex min-h-9 items-center rounded-full px-3 hover:bg-background hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">Connections</Link><Link href="/characters/new" className="inline-flex min-h-9 items-center rounded-full px-3 hover:bg-background hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">Create character</Link></div></div>
    </section>
  );
}
