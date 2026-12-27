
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

export interface ProfileUpdate {
  displayName?: string;
  username?: string | null;
  description?: string | null;
  avatarUrl?: string | null;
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

export async function updateMyProfile(
  userId: string,
  update: ProfileUpdate,
): Promise<Profile> {
  const supabase = await createClient();
  const values: {
    display_name?: string;
    username?: string | null;
    description?: string | null;
    avatar_url?: string | null;
  } = {};

  if (update.displayName !== undefined) {
    const displayName = update.displayName.trim();

    if (!displayName || displayName.length > 40) {
      throw new Error("Display name must be 1–40 characters.");
    }

    values.display_name = displayName;
  }

  if (update.username !== undefined) {
    const username = update.username?.trim().toLowerCase() || null;

    if (username && !/^[a-z0-9_]{3,24}$/.test(username)) {
      throw new Error(
        "Username must be 3–24 lowercase letters, numbers, or underscores.",
      );
    }

    values.username = username;
  }

  if (update.description !== undefined) {
    const description = update.description?.trim() || null;

    if (description && description.length > 300) {
      throw new Error("Description must be 300 characters or fewer.");
    }

    values.description = description;
  }

  if (update.avatarUrl !== undefined) {
    if (update.avatarUrl === null) {
      values.avatar_url = null;
    } else {
      const url = new URL(update.avatarUrl);

      if (url.protocol !== "https:" && url.protocol !== "http:") {
        throw new Error("Profile picture must use a valid image URL.");
      }

      values.avatar_url = update.avatarUrl;
    }
  }

  if (Object.keys(values).length === 0) {
    const current = await getMyProfile();

    if (!current) {
      throw new Error("Profile not found.");
    }

    return current.profile;
  }

  const { data, error } = await supabase
    .from("profiles")
    .update(values)
    .eq("id", userId)
    .select("id, display_name, username, description, avatar_url, followers_count, following_count, created_at")
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data) {
    throw new Error("Profile not found.");
  }

  return {
    id: data.id,
    displayName: data.display_name,
    username: data.username,
    description: data.description,
    avatarUrl: data.avatar_url,
    followersCount: data.followers_count,
    followingCount: data.following_count,
    createdAt: data.created_at,
  };
}

export async function setMyAvatarUrl(
  userId: string,
  avatarUrl: string | null,
): Promise<string | null> {
  const profile = await updateMyProfile(userId, { avatarUrl });
  return profile.avatarUrl;
}

/** Get another user's public profile. */
export async function getPublicProfile(
  userId: string,
): Promise<SocialProfile | null> {
  const supabase = await createClient();

  // Use the public view so profiles can be opened by guests
  // and by users who do not own the requested profile.
  const { data: profile, error } = await supabase
    .from("profiles_public")
    .select("id, display_name, username, description, avatar_url")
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
      // These fields are intentionally not exposed by profiles_public.
      followersCount: 0,
      followingCount: 0,
      createdAt: "",
    },
    isOwner: false,
    isGuest: false,
  };
}
