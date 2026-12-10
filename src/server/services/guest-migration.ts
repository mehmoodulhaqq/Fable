import { DISPLAY_NAME_MAX_LENGTH, INTEREST_IDS, MAX_INTERESTS } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";
import { normalizeText } from "@/lib/validation";
import type { ProfileSummary } from "@/types/domain";

const MAX_MIGRATED_CONVERSATIONS = 100;
const MAX_MIGRATED_MESSAGES = 500;
const MAX_MIGRATED_MESSAGE_LENGTH = 4000;

export interface GuestConversationInput {
  id?: unknown;
  characterId?: unknown;
  messages?: unknown;
  startedAt?: unknown;
  updatedAt?: unknown;
}

interface ValidMessage {
  role: "user" | "assistant";
  content: string;
  created_at: string;
}

/**
 * Copy local guest conversations into Supabase for the signed-in user.
 * Invalid or malformed data is ignored rather than aborting the whole
 * migration, and nothing local is removed by this function.
 */
export async function migrateGuestConversations(
  userId: string,
  conversations: unknown,
): Promise<{ migrated: number; details: string[] }> {
  const details: string[] = [];

  if (!Array.isArray(conversations)) {
    return { migrated: 0, details };
  }

  const supabase = await createClient();
  let migrated = 0;

  for (const raw of conversations.slice(0, MAX_MIGRATED_CONVERSATIONS)) {
    if (!raw || typeof raw !== "object") {
      continue;
    }
    const conv = raw as GuestConversationInput;
    if (typeof conv.characterId !== "string" || !conv.characterId.trim()) {
      continue;
    }

    const messages: ValidMessage[] = [];
    if (Array.isArray(conv.messages)) {
      for (const item of conv.messages.slice(0, MAX_MIGRATED_MESSAGES)) {
        if (!item || typeof item !== "object") {
          continue;
        }
        const message = item as Record<string, unknown>;
        if (message.role !== "user" && message.role !== "assistant") {
          continue;
        }
        if (typeof message.content !== "string" || !message.content.trim()) {
          continue;
        }
        messages.push({
          role: message.role,
          content: message.content.slice(0, MAX_MIGRATED_MESSAGE_LENGTH),
          created_at:
            typeof message.createdAt === "string"
              ? message.createdAt
              : new Date().toISOString(),
        });
      }
    }

    if (messages.length === 0) {
      continue;
    }

    const { data: created, error: conversationError } = await supabase
      .from("conversations")
      .insert({
        character_id: conv.characterId,
        creator_id: userId,
      })
      .select("id")
      .single();

    if (conversationError || !created) {
      details.push("A conversation could not be migrated.");
      continue;
    }

    const { error: messagesError } = await supabase
      .from("conversation_messages")
      .insert(
        messages.map((message) => ({
          conversation_id: created.id,
          role: message.role,
          content: message.content,
        })),
      );

    if (messagesError) {
      details.push("A conversation's messages could not be migrated.");
      continue;
    }

    migrated += 1;
  }

  return { migrated, details };
}


export interface GuestProfileInput {
  displayName?: string;
  interests?: string[];
}

export interface GuestMigrationResult {
  updated: boolean;
  profile: ProfileSummary;
  details?: string[];
  conversationsMigrated?: number;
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

/**
 * Migrates guest character images from guest-{sessionId}/ to user-{userId}/
 * in Supabase Storage. Updates gallery_items references if needed.
 * Idempotent: skips images already migrated. Safe to retry.
 * 
 * @param userId - The registered user's ID
 * @param guestSessionId - The guest session ID (from localStorage)
 * @returns { migratedCount: number; failedCount: number; details: string[] }
 */
export async function migrateGuestImages(
  userId: string,
  guestSessionId: string,
): Promise<{ migratedCount: number; failedCount: number; details: string[] }> {
  const supabase = await createClient();

  let failedCount: number = 0;
  const details: string[] = [];
  let skippedAlreadyMigrated = 0;
  let successfulMigrations = 0;

  try {
    // List all objects under guest-{sessionId}/ prefix
    const { data: guestObjects, error: listError } = await supabase.storage
      .from("character-images")
      .list(`guest-${guestSessionId}`);

    if (listError) {
      details.push(`Failed to list guest objects: ${listError.message}`);
      return { migratedCount: 0, failedCount: 1, details };
    }

    if (!guestObjects || guestObjects.length === 0) {
      details.push("No guest images found to migrate.");
      return { migratedCount: 0, failedCount: 0, details };
    }

    for (const object of guestObjects) {
      // Skip if not an image file
      const extension = object.name.split(".").pop() || "";
      if (!["png", "jpg", "jpeg", "webp"].includes(extension)) {
        details.push(`Skipping non-image object: ${object.name}`);
        continue;
      }

      const fileName = object.name.split("/").pop(); // uuid.jpg
      const newPath = `user-${userId}/${fileName}`; // user-userId/uuid.jpg

      // Check if a file with the same name already exists at destination
      const { data: destExists, error: destError } = await supabase.storage
        .from("character-images")
        .list(`user-${userId}`, {
          limit: 100,
        });

      if (destError) {
        details.push(`Error checking destination: ${destError.message}`);
        failedCount++;
        continue;
      }

      // Check if a file with the same name already exists at destination
      const alreadyExists = destExists?.some(
        (f) => f.name === fileName && !f.name.startsWith("guest-"),
      );

      if (alreadyExists) {
        skippedAlreadyMigrated++;
        details.push(`Skipped: ${fileName} already exists at user path`);
        continue;
      }

      // Copy the object from guest path to user path
      const { error: copyError } = await supabase.storage
        .from("character-images")
        .copy(`guest-${guestSessionId}/${fileName}`, `user-${userId}/${fileName}`);

      if (copyError) {
        details.push(`Failed to copy ${fileName}: ${copyError.message}`);
        failedCount++;
        continue;
      }

      // Update gallery_items references from old path to new path
      const { error: galleryError } = await supabase
        .from("gallery_items")
        .update({ image_url: newPath })
        .eq("image_url", `guest-${guestSessionId}/${fileName}`)
        .eq("user_id", userId);

      if (galleryError) {
        details.push(`Warning: gallery update failed for ${fileName}: ${galleryError.message}`);
        // Don't fail the whole migration for gallery update issues
        // Still delete the old object
        const { error: deleteError } = await supabase.storage
          .from("character-images")
          .remove([`guest-${guestSessionId}/${fileName}`]);

        if (deleteError) {
          details.push(`Warning: Failed to delete old guest object ${fileName}: ${deleteError.message}`);
        }
        continue;
      }

      // Delete the old guest object only after successful copy and gallery update
      const { error: deleteError } = await supabase.storage
        .from("character-images")
        .remove([`guest-${guestSessionId}/${fileName}`]);

      if (deleteError) {
        details.push(`Warning: Failed to delete old guest object ${fileName}: ${deleteError.message}`);
      }

      successfulMigrations++;
      details.push(`Migrated: ${fileName}`);
    }

    return {
      migratedCount: successfulMigrations + skippedAlreadyMigrated,
      failedCount: failedCount,
      details,
    };
  } catch (error) {
    details.push(`Migration error: ${error instanceof Error ? error.message : String(error)}`);
    return { migratedCount: 0, failedCount: 1, details };
  }
}