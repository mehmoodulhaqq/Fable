
import { cache } from "react";

import { INTEREST_IDS } from "@/lib/constants";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { normalizeText } from "@/lib/validation";
import { createAdminClient } from "@/lib/supabase/admin";

export type CharacterVisibility = "public" | "private";

export interface CharacterInput {
  name: string;
  tagline: string;
  description: string;
  definition: string;
  speakingStyle: string;
  visibility: CharacterVisibility;
  greetings: string[];
  categoryIds: string[];
  avatarUrl: string | null;
}

export interface CharacterCategory {
  id: string;
  name: string;
}

export interface CharacterProfile {
  id: string;
  name: string;
  tagline: string;
  description: string;
  avatarUrl: string | null;
  visibility: CharacterVisibility;
  chatCount: number;
  creatorId: string | null;
  creatorName: string;
  creatorUsername: string | null;
  categories: CharacterCategory[];
  greetings: string[];
  createdAt: string;
}

export interface RelatedCharacter {
  id: string;
  name: string;
  tagline: string;
  avatarUrl: string | null;
  chatCount: number;
  creatorName: string;
}

/**
 * Minimal character data required by the chat route.
 * Avoids loading profile categories, greetings and creator details
 * when preparing an AI response.
 */
export interface ChatCharacterProfile {
  id: string;
  name: string;
  tagline: string;
  description: string;
  visibility: CharacterVisibility;
  creatorId: string | null;
}

export interface EditableCharacter extends CharacterProfile {
  definition: string;
  speakingStyle: string;
  categoryIds: string[];
}

export interface CharacterPromptDetails {
  definition: string;
  speakingStyle: string;
}

export class CharacterError extends Error {
  readonly status: 400 | 403 | 404 | 500;

  constructor(message: string, status: 400 | 403 | 404 | 500 = 400) {
    super(message);
    this.name = "CharacterError";
    this.status = status;
  }
}

export interface CharacterValidation {
  values: CharacterInput;
  errors: Record<string, string>;
}

function readText(value: unknown): string {
  return typeof value === "string" ? normalizeText(value) : "";
}

function readAvatarUrl(value: unknown, errors: Record<string, string>) {
  const raw = typeof value === "string" ? value.trim() : "";

  if (!raw) {
    return null;
  }

  try {
    const url = new URL(raw);

    if (url.protocol !== "https:" && url.protocol !== "http:") {
      throw new Error("Unsupported protocol");
    }

    return url.toString();
  } catch {
    errors.avatarUrl = "Use a valid image URL.";
    return null;
  }
}

export function parseCharacterInput(raw: unknown): CharacterValidation {
  const body =
    raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const errors: Record<string, string> = {};

  const name = readText(body.name);
  const tagline = readText(body.tagline);
  const description = readText(body.description);
  const definition = readText(body.definition);
  const speakingStyle = readText(body.speakingStyle);

  if (!name) {
    errors.name = "Character name is required.";
  }

  if (!tagline) {
    errors.tagline = "Tagline is required.";
  }

  if (!description) {
    errors.description = "Description is required.";
  }

  if (!definition) {
    errors.definition = "Character definition is required.";
  }

  if (!speakingStyle) {
    errors.speakingStyle = "Speaking style is required.";
  }

  const rawGreetings = Array.isArray(body.greetings) ? body.greetings : [];
  const greetings = [
    ...new Set(
      rawGreetings
        .filter((greeting): greeting is string => typeof greeting === "string")
        .map(normalizeText)
        .filter(Boolean),
    ),
  ];

  if (greetings.length === 0) {
    errors.greetings = "Add at least one greeting.";
  }

  const rawCategoryIds = Array.isArray(body.categoryIds)
    ? body.categoryIds
    : [];

  const categoryIds = [
    ...new Set(
      rawCategoryIds.filter(
        (id): id is string => typeof id === "string" && INTEREST_IDS.has(id),
      ),
    ),
  ];

  const rawVisibility = body.visibility;
  const visibility: CharacterVisibility =
    rawVisibility === "private" ? "private" : "public";

  if (
    rawVisibility !== undefined &&
    rawVisibility !== "public" &&
    rawVisibility !== "private"
  ) {
    errors.visibility = "Choose public or private.";
  }

  return {
    values: {
      name,
      tagline,
      description,
      definition,
      speakingStyle,
      visibility,
      greetings,
      categoryIds,
      avatarUrl: readAvatarUrl(body.avatarUrl, errors),
    },
    errors,
  };
}

const profileColumns =
  "id, creator_id, name, tagline, description, avatar_url, visibility, chat_count, created_at";

async function loadCategories(
  categoryIds: string[],
): Promise<CharacterCategory[]> {
  if (categoryIds.length === 0) {
    return [];
  }

  const supabase = await createClient();

  const { data, error } = await supabase
    .from("categories")
    .select("id, name")
    .in("id", categoryIds)
    .order("sort_order", { ascending: true });

  if (error) {
    throw error;
  }

  return data ?? [];
}

/**
 * Loads only the character fields required to generate a chat response.
 *
 * Unlike getCharacterProfile(), this does not load categories,
 * greetings, creator profile details or chat counts.
 */
export async function getCharacterForChat(
  characterId: string,
): Promise<ChatCharacterProfile | null> {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const supabase = await createClient();

  const { data, error } = await supabase
    .from("characters")
    .select("id, creator_id, name, tagline, description, visibility")
    .eq("id", characterId)
    .maybeSingle();

  if (error) {
    console.error("Could not load a character for chat", error);
    return null;
  }

  if (!data) {
    return null;
  }

  return {
    id: data.id,
    name: data.name,
    tagline: data.tagline,
    description: data.description,
    visibility: data.visibility,
    creatorId: data.creator_id,
  };
}

/**
 * Loads a character profile.
 *
 * React cache() deduplicates calls with the same characterId
 * during the current server render.
 */
export const getCharacterProfile = cache(
  async (characterId: string): Promise<CharacterProfile | null> => {
    if (!isSupabaseConfigured()) {
      return null;
    }

    const supabase = await createClient();

    const { data: character, error } = await supabase
      .from("characters")
      .select(profileColumns)
      .eq("id", characterId)
      .maybeSingle();

    if (error) {
      console.error("Could not load a character", error);
      return null;
    }

    if (!character) {
      return null;
    }

    const [linksResult, greetingsResult, creatorResult] = await Promise.all([
      supabase
        .from("character_categories")
        .select("category_id")
        .eq("character_id", characterId),

      supabase
        .from("character_greetings")
        .select("content")
        .eq("character_id", characterId)
        .order("sort_order", { ascending: true }),

      character.creator_id
        ? supabase
            .from("profiles_public")
            .select("display_name, username")
            .eq("id", character.creator_id)
            .maybeSingle()
        : Promise.resolve({ data: null, error: null }),
    ]);

    if (linksResult.error) {
      console.error("Could not load character categories", linksResult.error);
    }

    if (greetingsResult.error) {
      console.error("Could not load character greetings", greetingsResult.error);
    }

    if (creatorResult.error) {
      console.error("Could not load character creator", creatorResult.error);
    }

    const categoryIds = (linksResult.data ?? []).map(
      (link) => link.category_id,
    );

    let categories: CharacterCategory[] = [];

    try {
      categories = await loadCategories(categoryIds);
    } catch (error) {
      console.error("Could not load categories", error);
    }

    const creator = creatorResult.data;

    return {
      id: character.id,
      name: character.name,
      tagline: character.tagline,
      description: character.description,
      avatarUrl: character.avatar_url,
      visibility: character.visibility,
      chatCount: character.chat_count,
      creatorId: character.creator_id,
      creatorName: creator?.display_name || "Fable",
      creatorUsername: creator?.username ?? null,
      categories,
      greetings: (greetingsResult.data ?? []).map(
        (greeting) => greeting.content,
      ),
      createdAt: character.created_at,
    };
  },
);

/**
 * Loads public characters sharing at least one category with the current
 * character. The current character is excluded from the results.
 */
export async function getRelatedCharacters(
  characterId: string,
  categoryIds: string[],
): Promise<RelatedCharacter[]> {
  if (!isSupabaseConfigured() || categoryIds.length === 0) {
    return [];
  }

  try {
    const supabase = await createClient();

    const uniqueCategoryIds = [...new Set(categoryIds)];

    const { data: categoryLinks, error: categoryError } = await supabase
      .from("character_categories")
      .select("character_id")
      .in("category_id", uniqueCategoryIds)
      .neq("character_id", characterId);

    if (categoryError) {
      throw categoryError;
    }

    const relatedIds = [
      ...new Set((categoryLinks ?? []).map((link) => link.character_id)),
    ];

    if (relatedIds.length === 0) {
      return [];
    }

    const { data: characters, error: charactersError } = await supabase
      .from("characters")
      .select(
        "id, name, tagline, avatar_url, chat_count, creator_id, created_at",
      )
      .in("id", relatedIds)
      .eq("visibility", "public")
      .order("chat_count", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(8);

    if (charactersError) {
      throw charactersError;
    }

    if (!characters?.length) {
      return [];
    }

    const creatorIds = [
      ...new Set(
        characters
          .map((character) => character.creator_id)
          .filter((id): id is string => Boolean(id)),
      ),
    ];

    const { data: creators, error: creatorsError } =
      creatorIds.length > 0
        ? await supabase
            .from("profiles_public")
            .select("id, display_name")
            .in("id", creatorIds)
        : { data: [], error: null };

    if (creatorsError) {
      throw creatorsError;
    }

    const creatorNames = new Map(
      (creators ?? []).map((creator) => [
        creator.id,
        creator.display_name,
      ]),
    );

    return characters.map((character) => ({
      id: character.id,
      name: character.name,
      tagline: character.tagline,
      avatarUrl: character.avatar_url,
      chatCount: character.chat_count,
      creatorName: character.creator_id
        ? creatorNames.get(character.creator_id) ?? "Fable"
        : "Fable",
    }));
  } catch (error) {
    console.error("Could not load related characters", error);
    return [];
  }
}

/**
 * Retrieves private roleplay details for an authorized chat.
 *
 * When the chat route supplies an already-loaded character,
 * its duplicate authorization query is skipped.
 *
 * When no character is supplied, this function performs its own
 * database lookup, preserving authorization for existing callers.
 */
export async function getCharacterPromptDetails(
  characterId: string,
  userId: string | null,
  authorizedCharacter?: ChatCharacterProfile,
): Promise<CharacterPromptDetails | null> {
  if (!isSupabaseConfigured()) {
    return null;
  }

  try {
    let character: Pick<
      ChatCharacterProfile,
      "id" | "visibility" | "creatorId"
    > | null = null;

    if (authorizedCharacter?.id === characterId) {
      character = authorizedCharacter;
    } else {
      const supabase = await createClient();

      const { data, error } = await supabase
        .from("characters")
        .select("id, creator_id, visibility")
        .eq("id", characterId)
        .maybeSingle();

      if (error) {
        console.error(
          "Could not verify character access for chat",
          error,
        );
        return null;
      }

      if (!data) {
        return null;
      }

      character = {
        id: data.id,
        visibility: data.visibility,
        creatorId: data.creator_id,
      };
    }

    if (
      character.visibility === "private" &&
      character.creatorId !== userId
    ) {
      return null;
    }

    const admin = createAdminClient();

    const { data, error } = await admin
      .from("character_private_details")
      .select("definition, speaking_style")
      .eq("character_id", characterId)
      .maybeSingle();

    if (error) {
      console.error("Could not load character prompt details", error);
      return null;
    }

    return {
      definition: data?.definition ?? "",
      speakingStyle: data?.speaking_style ?? "",
    };
  } catch (error) {
    console.error("Could not initialize character prompt access", error);
    return null;
  }
}

export async function getEditableCharacter(
  userId: string,
  characterId: string,
): Promise<EditableCharacter | null> {
  const profile = await getCharacterProfile(characterId);

  if (!profile || profile.creatorId !== userId) {
    return null;
  }

  const supabase = await createClient();

  const [detailsResult, linksResult] = await Promise.all([
    supabase
      .from("character_private_details")
      .select("definition, speaking_style")
      .eq("character_id", characterId)
      .maybeSingle(),

    supabase
      .from("character_categories")
      .select("category_id")
      .eq("character_id", characterId),
  ]);

  if (detailsResult.error) {
    console.error("Could not load character details", detailsResult.error);
  }

  if (linksResult.error) {
    console.error("Could not load character categories", linksResult.error);
  }

  return {
    ...profile,
    definition: detailsResult.data?.definition ?? "",
    speakingStyle: detailsResult.data?.speaking_style ?? "",
    categoryIds: (linksResult.data ?? []).map(
      (link) => link.category_id,
    ),
  };
}

export async function createCharacter(
  userId: string,
  input: CharacterInput,
): Promise<string> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("characters")
    .insert({
      creator_id: userId,
      name: input.name,
      tagline: input.tagline,
      description: input.description,
      avatar_url: input.avatarUrl,
      visibility: input.visibility,
    })
    .select("id")
    .single();

  if (error || !data) {
    console.error("Could not create a character", error);
    throw new CharacterError("Could not create the character.", 500);
  }

  try {
    const details = await supabase.from("character_private_details").insert({
      character_id: data.id,
      definition: input.definition,
      speaking_style: input.speakingStyle,
    });

    if (details.error) {
      throw details.error;
    }

    const greetings = await supabase.from("character_greetings").insert(
      input.greetings.map((content, index) => ({
        character_id: data.id,
        content,
        sort_order: index,
      })),
    );

    if (greetings.error) {
      throw greetings.error;
    }

    if (input.categoryIds.length > 0) {
      const categories = await supabase.from("character_categories").insert(
        input.categoryIds.map((categoryId) => ({
          character_id: data.id,
          category_id: categoryId,
        })),
      );

      if (categories.error) {
        throw categories.error;
      }
    }
  } catch (error) {
    console.error("Could not finish creating the character", error);

    await supabase
      .from("characters")
      .delete()
      .eq("id", data.id)
      .eq("creator_id", userId);

    throw new CharacterError("Could not create the character.", 500);
  }

  return data.id;
}

export async function updateCharacter(
  userId: string,
  characterId: string,
  input: CharacterInput,
): Promise<void> {
  const supabase = await createClient();

  const { data: existing, error: readError } = await supabase
    .from("characters")
    .select("id, creator_id")
    .eq("id", characterId)
    .maybeSingle();

  if (readError) {
    console.error("Could not load a character for editing", readError);
    throw new CharacterError("Could not save the character.", 500);
  }

  if (!existing || existing.creator_id !== userId) {
    throw new CharacterError("Character not found.", 404);
  }

  const { error: updateError } = await supabase
    .from("characters")
    .update({
      name: input.name,
      tagline: input.tagline,
      description: input.description,
      avatar_url: input.avatarUrl,
      visibility: input.visibility,
    })
    .eq("id", characterId)
    .eq("creator_id", userId);

  if (updateError) {
    console.error("Could not update a character", updateError);
    throw new CharacterError("Could not save the character.", 500);
  }

  const details = await supabase.from("character_private_details").upsert(
    {
      character_id: characterId,
      definition: input.definition,
      speaking_style: input.speakingStyle,
    },
    { onConflict: "character_id" },
  );

  if (details.error) {
    console.error("Could not update character details", details.error);
    throw new CharacterError("Could not save the character.", 500);
  }

  const { error: deleteGreetingsError } = await supabase
    .from("character_greetings")
    .delete()
    .eq("character_id", characterId);

  if (deleteGreetingsError) {
    console.error(
      "Could not replace character greetings",
      deleteGreetingsError,
    );
    throw new CharacterError("Could not save the character.", 500);
  }

  const greetings = await supabase.from("character_greetings").insert(
    input.greetings.map((content, index) => ({
      character_id: characterId,
      content,
      sort_order: index,
    })),
  );

  if (greetings.error) {
    console.error("Could not save character greetings", greetings.error);
    throw new CharacterError("Could not save the character.", 500);
  }

  const { error: deleteCategoriesError } = await supabase
    .from("character_categories")
    .delete()
    .eq("character_id", characterId);

  if (deleteCategoriesError) {
    console.error(
      "Could not replace character categories",
      deleteCategoriesError,
    );
    throw new CharacterError("Could not save the character.", 500);
  }

  if (input.categoryIds.length > 0) {
    const categories = await supabase.from("character_categories").insert(
      input.categoryIds.map((categoryId) => ({
        character_id: characterId,
        category_id: categoryId,
      })),
    );

    if (categories.error) {
      console.error("Could not save character categories", categories.error);
      throw new CharacterError("Could not save the character.", 500);
    }
  }
}
