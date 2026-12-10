import { createClient } from "@/lib/supabase/server";

export interface Profile {
  id: string;
  displayName: string;
  username: string | null;
  description: string | null;
  avatarUrl: string | null;
  followersCount: number;
  followingCount: number;
  createdAt: string;
}

export interface SocialProfile {
  profile: Profile;
  isOwner: boolean;
  isGuest: boolean;
}

/** Get the profile for the currently signed-in user. */
export async function getMyProfile(): Promise<SocialProfile | null> {
  const supabase = await createClient();
  const { data: user } = await supabase.auth.getUser();

  if (!user?.user) {
    return null;
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("id, display_name, username, description, avatar_url, followers_count, following_count, created_at")
    .eq("id", user.user.id)
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (!profile) {
    return null;
  }

  return {
    profile: {
      id: profile.id,
      displayName: profile.display_name,
      username: profile.username,
      description: profile.description,
      avatarUrl: profile.avatar_url,
      followersCount: profile.followers_count,
      followingCount: profile.following_count,
      createdAt: profile.created_at,
    },
    isOwner: true,
    isGuest: false,
  };
}

/** Get another user's public profile. */
export async function getPublicProfile(
  userId: string,
): Promise<SocialProfile | null> {
  const supabase = await createClient();

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("id, display_name, username, description, avatar_url, followers_count, following_count, created_at")
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (!profile) {
    return null;
  }

  return {
    profile: {
      id: profile.id,
      displayName: profile.display_name,
      username: profile.username,
      description: profile.description,
      avatarUrl: profile.avatar_url,
      followersCount: profile.followers_count,
      followingCount: profile.following_count,
      createdAt: profile.created_at,
    },
    isOwner: false,
    isGuest: false,
  };
}
