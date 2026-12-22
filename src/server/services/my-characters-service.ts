import { isSupabaseConfigured, createClient } from "@/lib/supabase/server";
import {
  getCharacterProfile,
  type CharacterProfile,
} from "@/server/services/character-service";

/**
 * Retrieves all characters created by the specified user.
 *
 * Includes both public and private characters.
 * The creator ID filter ensures that only the user's own
 * characters are included in the result.
 */
export async function getMyCharacters(
  userId: string,
): Promise<CharacterProfile[]> {
  if (!userId || !isSupabaseConfigured()) {
    return [];
  }

  try {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from("characters")
      .select("id")
      .eq("creator_id", userId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Could not load your characters", error);
      return [];
    }

    if (!data || data.length === 0) {
      return [];
    }

    const characters = await Promise.all(
      data.map((character) => getCharacterProfile(character.id)),
    );

    return characters.filter(
      (character): character is CharacterProfile =>
        character !== null && character.creatorId === userId,
    );
  } catch (error) {
    console.error("Could not retrieve your characters", error);
    return [];
  }
}

/**
 * Retrieves the total number of characters created by a user.
 *
 * Includes both public and private characters.
 * Uses a lightweight count query instead of fetching character data.
 */
export async function getMyCharactersCount(
  userId: string,
): Promise<number> {
  if (!userId || !isSupabaseConfigured()) {
    return 0;
  }

  try {
    const supabase = await createClient();

    const { count, error } = await supabase
      .from("characters")
      .select("id", { count: "exact", head: true })
      .eq("creator_id", userId);

    if (error) {
      console.error("Could not count your characters", error);
      return 0;
    }

    return count ?? 0;
  } catch (error) {
    console.error("Could not retrieve your character count", error);
    return 0;
  }
}