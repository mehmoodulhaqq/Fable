import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

export interface DiscoveryCategory {
  id: string;
  name: string;
}

export type DiscoverySort = "latest" | "trending";

export interface DiscoveryCharacter {
  id: string;
  name: string;
  tagline: string;
  avatarUrl: string | null;
  chatCount: number;
  creatorId: string | null;
  creatorName: string;
  categories: string[];
}

export const DEFAULT_CREATOR_NAME = "Fable";

const FEED_LIMIT = 24;

export async function getDiscoveryCategories(): Promise<DiscoveryCategory[]> {
  if (!isSupabaseConfigured()) {
    return [];
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("categories")
      .select("id, name")
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true });

    if (error) {
      throw error;
    }

    return data ?? [];
  } catch (error) {
    console.error("Could not load discovery categories", error);

    return [];
  }
}

interface CharacterQueryOptions {
  categoryId?: string | null;
  sort?: DiscoverySort;
}

export async function getDiscoveryCharacters({
  categoryId = null,
  sort = "latest",
}: CharacterQueryOptions = {}): Promise<DiscoveryCharacter[]> {
  if (!isSupabaseConfigured()) {
    return [];
  }

  try {
    const supabase = await createClient();
    let characterIds: string[] | null = null;

    if (categoryId) {
      const { data: links, error: linkError } = await supabase
        .from("character_categories")
        .select("character_id")
        .eq("category_id", categoryId);

      if (linkError) {
        throw linkError;
      }

      characterIds = [
        ...new Set((links ?? []).map((link) => link.character_id)),
      ];

      if (characterIds.length === 0) {
        return [];
      }
    }

    const baseQuery = supabase
      .from("characters")
      .select("id, name, tagline, avatar_url, chat_count, creator_id")
      .eq("visibility", "public");

    const filteredQuery = characterIds
      ? baseQuery.in("id", characterIds)
      : baseQuery;

    const orderedQuery =
      sort === "trending"
        ? filteredQuery
            .order("chat_count", { ascending: false })
            .order("created_at", { ascending: false })
        : filteredQuery.order("created_at", { ascending: false });

    const { data: characterRows, error: characterError } =
      await orderedQuery.limit(FEED_LIMIT);

    if (characterError) {
      throw characterError;
    }

    const rows = characterRows ?? [];

    if (rows.length === 0) {
      return [];
    }

    const ids = rows.map((row) => row.id);
    const creatorIds = [
      ...new Set(
        rows
          .map((row) => row.creator_id)
          .filter((id): id is string => Boolean(id)),
      ),
    ];

    const creatorNames = new Map<string, string>();
    const characterCategories = new Map<string, string[]>();

    if (creatorIds.length > 0) {
      const { data: creators, error: creatorError } = await supabase
        .from("profiles")
        .select("id, display_name")
        .in("id", creatorIds);

      if (creatorError) {
        throw creatorError;
      }

      for (const creator of creators ?? []) {
        creatorNames.set(creator.id, creator.display_name);
      }
    }

    const { data: links, error: linksError } = await supabase
      .from("character_categories")
      .select("character_id, category_id")
      .in("character_id", ids);

    if (linksError) {
      throw linksError;
    }

    for (const link of links ?? []) {
      const existing = characterCategories.get(link.character_id) ?? [];
      existing.push(link.category_id);
      characterCategories.set(link.character_id, existing);
    }

    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      tagline: row.tagline,
      avatarUrl: row.avatar_url,
      chatCount: row.chat_count,
      creatorId: row.creator_id,
      creatorName: row.creator_id
        ? (creatorNames.get(row.creator_id) ?? DEFAULT_CREATOR_NAME)
        : DEFAULT_CREATOR_NAME,
      categories: characterCategories.get(row.id) ?? [],
    }));
  } catch (error) {
    console.error("Could not load discovery characters", error);

    return [];
  }
}
