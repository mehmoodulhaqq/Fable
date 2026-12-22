import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/server/security/authorization";

export type MemoryKind = "preference" | "event" | "backstory";

export interface Memory {
  id: string;
  characterId: string;
  userId: string | null;
  kind: MemoryKind;
  content: string;
  createdAt: string;
  updatedAt: string;
}

function mapMemory(memory: {
  id: string;
  character_id: string;
  user_id: string | null;
  kind: string;
  content: string;
  created_at: string;
  updated_at: string;
}): Memory {
  return {
    id: memory.id,
    characterId: memory.character_id,
    userId: memory.user_id,
    kind: memory.kind as MemoryKind,
    content: memory.content,
    createdAt: memory.created_at,
    updatedAt: memory.updated_at,
  };
}

const MEMORY_SELECT =
  "id, character_id, user_id, kind, content, created_at, updated_at";

function validateMemoryContent(content: string): string {
  const trimmedContent = content.trim();

  if (!trimmedContent) {
    throw new Error("Memory content cannot be empty.");
  }

  return trimmedContent;
}

/**
 * Lists memories for a character and an already-authenticated user.
 *
 * The chat route can use this function directly because it has
 * already authenticated the user. This avoids repeating the
 * authentication lookup during chat preparation.
 *
 * User scoping is still enforced by the database query.
 */
export async function listMemoriesForCharacterForUser(
  characterId: string,
  userId: string,
): Promise<Memory[]> {
  if (!userId) {
    return [];
  }

  const supabase = await createClient();

  const { data, error } = await supabase
    .from("memories")
    .select(MEMORY_SELECT)
    .eq("character_id", characterId)
    .eq("user_id", userId)
    .order("created_at", { ascending: true });

  if (error) {
    throw error;
  }

  return (data ?? []).map(mapMemory);
}

/**
 * Existing authenticated-user helper.
 *
 * Kept for existing callers so their behavior does not change.
 */
export async function listMemoriesForCharacter(
  characterId: string,
): Promise<Memory[]> {
  const user = await getCurrentUser().catch(() => null);

  if (!user) {
    return [];
  }

  return listMemoriesForCharacterForUser(characterId, user.id);
}

export async function addMemory(
  characterId: string,
  kind: MemoryKind,
  content: string,
): Promise<Memory> {
  const user = await getCurrentUser().catch(() => null);

  if (!user) {
    throw new Error("You must be signed in to save memories.");
  }

  const trimmedContent = validateMemoryContent(content);

  const supabase = await createClient();

  const { data, error } = await supabase
    .from("memories")
    .insert({
      character_id: characterId,
      user_id: user.id,
      kind,
      content: trimmedContent,
    })
    .select(MEMORY_SELECT)
    .single();

  if (error || !data) {
    throw error ?? new Error("Could not add the memory.");
  }

  return mapMemory(data);
}

export async function updateMemory(
  memoryId: string,
  kind: MemoryKind,
  content: string,
): Promise<Memory | null> {
  const user = await getCurrentUser().catch(() => null);

  if (!user) {
    throw new Error("You must be signed in to edit memories.");
  }

  const trimmedContent = validateMemoryContent(content);

  const supabase = await createClient();

  const { data, error } = await supabase
    .from("memories")
    .update({
      kind,
      content: trimmedContent,
    })
    .eq("id", memoryId)
    .eq("user_id", user.id)
    .select(MEMORY_SELECT)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data ? mapMemory(data) : null;
}

export async function deleteMemory(memoryId: string): Promise<boolean> {
  const user = await getCurrentUser().catch(() => null);

  if (!user) {
    return false;
  }

  const supabase = await createClient();

  const { data, error } = await supabase
    .from("memories")
    .delete()
    .eq("id", memoryId)
    .eq("user_id", user.id)
    .select("id");

  if (error) {
    throw error;
  }

  return (data ?? []).length > 0;
}