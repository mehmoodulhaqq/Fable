
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

export interface DiscoveryCategory {
  id: string;
  name: string;
}

export type DiscoverySort = "latest" | "trending";
export type SearchSort = "relevance" | "popular";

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

export interface CreatorSearchResult {
  id: string;
  displayName: string;
  username: string | null;
  description: string | null;
  avatarUrl: string | null;
}

export const DEFAULT_CREATOR_NAME = "Fable";

const FEED_LIMIT = 24;
const SEARCH_LIMIT = 24;
const CREATOR_LIMIT = 12;
const RELEVANCE_POOL = 60;

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

interface CharacterRow {
  id: string;
  name: string;
  tagline: string;
  avatar_url: string | null;
  chat_count: number;
  creator_id: string | null;
}

const characterColumns =
  "id, name, tagline, avatar_url, chat_count, creator_id";

export function sanitizeSearchQuery(value: string | null | undefined): string {
  if (!value) {
    return "";
  }

  return value
    .replace(/[,_%()\\"]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60);
}

async function getCategoryCharacterIds(
  supabase: SupabaseClient,
  categoryId: string,
): Promise<string[]> {
  const { data, error } = await supabase
    .from("character_categories")
    .select("character_id")
    .eq("category_id", categoryId);

  if (error) {
    throw error;
  }

  return [...new Set((data ?? []).map((link) => link.character_id))];
}

async function hydrateCharacters(
  supabase: SupabaseClient,
  rows: CharacterRow[],
): Promise<DiscoveryCharacter[]> {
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

  // These lookups are independent, so run them concurrently.
  // Keep creator data on the public view for guest-safe access.
  const creatorQuery =
    creatorIds.length > 0
      ? supabase
          .from("profiles_public")
          .select("id, display_name")
          .in("id", creatorIds)
      : null;

  const linksQuery = supabase
    .from("character_categories")
    .select("character_id, category_id")
    .in("character_id", ids);

  const [creatorResult, linksResult] = await Promise.all([
    creatorQuery ?? Promise.resolve({ data: [], error: null }),
    linksQuery,
  ]);

  if (creatorResult.error) {
    throw creatorResult.error;
  }

  if (linksResult.error) {
    throw linksResult.error;
  }

  const creatorNames = new Map<string, string>();

  for (const creator of creatorResult.data ?? []) {
    creatorNames.set(creator.id, creator.display_name);
  }

  const characterCategories = new Map<string, string[]>();

  for (const link of linksResult.data ?? []) {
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
}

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
      characterIds = await getCategoryCharacterIds(supabase, categoryId);

      if (characterIds.length === 0) {
        return [];
      }
    }

    const baseQuery = supabase
      .from("characters")
      .select(characterColumns)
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

    const { data, error } = await orderedQuery.limit(FEED_LIMIT);

    if (error) {
      throw error;
    }

    return hydrateCharacters(supabase, data ?? []);
  } catch (error) {
    console.error("Could not load discovery characters", error);
    return [];
  }
}

interface SearchOptions {
  categoryId?: string | null;
  sort?: SearchSort;
  limit?: number;
}

export async function getTrendingSearches(limit = 6): Promise<string[]> {
  if (!isSupabaseConfigured()) {
    return [];
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("characters")
      .select("name")
      .eq("visibility", "public")
      .order("chat_count", { ascending: false })
      .limit(limit);

    if (error) {
      throw error;
    }

    return (data ?? []).map((row) => row.name);
  } catch (error) {
    console.error("Could not load trending searches", error);
    return [];
  }
}

function relevanceScore(value: string, query: string): number {
  const normalized = value.toLowerCase();

  if (normalized === query) {
    return 3;
  }

  if (normalized.startsWith(query)) {
    return 2;
  }

  if (normalized.includes(query)) {
    return 1;
  }

  return 0;
}

export async function searchCharacters(
  rawQuery: string,
  {
    categoryId = null,
    sort = "relevance",
    limit = SEARCH_LIMIT,
  }: SearchOptions = {},
): Promise<DiscoveryCharacter[]> {
  const query = sanitizeSearchQuery(rawQuery);

  if (!query || !isSupabaseConfigured()) {
    return [];
  }

  try {
    const supabase = await createClient();
    let characterIds: string[] | null = null;

    if (categoryId) {
      characterIds = await getCategoryCharacterIds(supabase, categoryId);

      if (characterIds.length === 0) {
        return [];
      }
    }

    const pattern = `%${query}%`;
    const baseQuery = supabase
      .from("characters")
      .select(characterColumns)
      .eq("visibility", "public")
      .or(`name.ilike.${pattern},tagline.ilike.${pattern}`);

    const filteredQuery = characterIds
      ? baseQuery.in("id", characterIds)
      : baseQuery;

    const orderedQuery =
      sort === "popular"
        ? filteredQuery.order("chat_count", { ascending: false })
        : filteredQuery;

    const { data, error } = await orderedQuery.limit(
      sort === "relevance" ? RELEVANCE_POOL : limit,
    );

    if (error) {
      throw error;
    }

    const rows = data ?? [];

    if (sort !== "relevance") {
      return hydrateCharacters(supabase, rows.slice(0, limit));
    }

    const normalized = query.toLowerCase();
    const ranked = [...rows].sort((a, b) => {
      const scoreDifference =
        relevanceScore(b.name, normalized) -
        relevanceScore(a.name, normalized);

      return scoreDifference !== 0
        ? scoreDifference
        : b.chat_count - a.chat_count;
    });

    return hydrateCharacters(supabase, ranked.slice(0, limit));
  } catch (error) {
    console.error("Could not search characters", error);
    return [];
  }
}

export async function searchCreators(
  rawQuery: string,
  { limit = CREATOR_LIMIT }: { limit?: number } = {},
): Promise<CreatorSearchResult[]> {
  const query = sanitizeSearchQuery(rawQuery);

  if (!query || !isSupabaseConfigured()) {
    return [];
  }

  try {
    const supabase = await createClient();
    const pattern = `%${query}%`;

    // Search the public profile view instead of the private profiles table.
    const { data, error } = await supabase
      .from("profiles_public")
      .select("id, display_name, username, description, avatar_url")
      .or(`display_name.ilike.${pattern},username.ilike.${pattern}`)
      .limit(RELEVANCE_POOL);

    if (error) {
      throw error;
    }

    const normalized = query.toLowerCase();

    return (data ?? [])
      .sort((a, b) => {
        const scoreDifference =
          relevanceScore(b.display_name, normalized) -
          relevanceScore(a.display_name, normalized);

        return scoreDifference !== 0
          ? scoreDifference
          : a.display_name.localeCompare(b.display_name);
      })
      .slice(0, limit)
      .map((creator) => ({
        id: creator.id,
        displayName: creator.display_name,
        username: creator.username,
        description: creator.description,
        avatarUrl: creator.avatar_url,
      }));
  } catch (error) {
    console.error("Could not search creators", error);
    return [];
  }
}
