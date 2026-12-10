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

export async function listMemoriesForCharacter(
  characterId: string,
): Promise<Memory[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("memories")
    .select("id, character_id, user_id, kind, content, created_at, updated_at")
    .eq("character_id", characterId)
    .order("created_at", { ascending: true });

  if (error) {
    throw error;
  }

  return (data ?? []).map((memory) => ({
    id: memory.id,
    characterId: memory.character_id,
    userId: memory.user_id,
    kind: memory.kind as MemoryKind,
    content: memory.content,
    createdAt: memory.created_at,
    updatedAt: memory.updated_at,
  }));
}

export async function addMemory(
  characterId: string,
  kind: MemoryKind,
  content: string,
): Promise<Memory> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("memories")
    .insert({
      character_id: characterId,
      kind,
      content,
    })
    .select("id, character_id, user_id, kind, content, created_at, updated_at")
    .single();

  if (error || !data) {
    throw error ?? new Error("Could not add the memory.");
  }

  return {
    id: data.id,
    characterId: data.character_id,
    userId: data.user_id,
    kind: data.kind as MemoryKind,
    content: data.content,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  };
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
