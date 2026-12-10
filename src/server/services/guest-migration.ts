import { DISPLAY_NAME_MAX_LENGTH, INTEREST_IDS, MAX_INTERESTS } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";
import { normalizeText } from "@/lib/validation";
import type { ProfileSummary } from "@/types/domain";

export interface GuestProfileInput {
  displayName?: string;
  interests?: string[];
}

export interface GuestMigrationResult {
  updated: boolean;
  profile: ProfileSummary;
}

export function sanitizeInterests(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const interests: string[] = [];

  for (const entry of value) {
    if (typeof entry !== "string" || !INTEREST_IDS.has(entry)) {
      continue;
    }

    if (!interests.includes(entry)) {
      interests.push(entry);
    }

    if (interests.length === MAX_INTERESTS) {
      break;
    }
  }

  return interests;
}

function toProfileSummary(row: {
  display_name: string;
  interests: string[];
  onboarding_completed: boolean;
}): ProfileSummary {
  return {
    displayName: row.display_name,
    interests: row.interests,
    onboardingCompleted: row.onboarding_completed,
  };
}

/**
 * Merges local guest profile data into the signed-in account without
 * overwriting the account's existing choices.
 */
export async function migrateGuestData(
  userId: string,
  guest: GuestProfileInput,
): Promise<GuestMigrationResult> {
  const supabase = await createClient();

  const { data: row, error } = await supabase
    .from("profiles")
    .select("display_name, interests, onboarding_completed")
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  const current: ProfileSummary = row
    ? toProfileSummary(row)
    : { displayName: "", interests: [], onboardingCompleted: false };

  const guestName = normalizeText(guest.displayName ?? "");
  const guestInterests = sanitizeInterests(guest.interests);

  const displayName =
    guestName &&
    guestName.length <= DISPLAY_NAME_MAX_LENGTH &&
    !current.displayName
      ? guestName
      : undefined;

  const mergedInterests = [...current.interests];

  for (const interest of guestInterests) {
    if (!mergedInterests.includes(interest)) {
      mergedInterests.push(interest);
    }
  }

  const interestsChanged =
    mergedInterests.length !== current.interests.length;
  const interests = interestsChanged
    ? mergedInterests.slice(0, MAX_INTERESTS)
    : undefined;

  if (!displayName && !interests) {
    return { updated: false, profile: current };
  }

  if (!row) {
    const { data: created, error: insertError } = await supabase
      .from("profiles")
      .insert({
        id: userId,
        display_name: displayName ?? "",
        interests: interests ?? [],
      })
      .select("display_name, interests, onboarding_completed")
      .single();

    if (insertError) {
      throw insertError;
    }

    return { updated: true, profile: toProfileSummary(created) };
  }

  const { data: updatedRow, error: updateError } = await supabase
    .from("profiles")
    .update({
      ...(displayName ? { display_name: displayName } : {}),
      ...(interests ? { interests } : {}),
    })
    .eq("id", userId)
    .select("display_name, interests, onboarding_completed")
    .single();

  if (updateError) {
    throw updateError;
  }

  return { updated: true, profile: toProfileSummary(updatedRow) };
}
