
import { createClient } from "@/lib/supabase/server";

export interface Group {
  id: string;
  name: string;
  description: string | null;
  creatorId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface GroupMember {
  userId: string;
  name: string;
  avatarUrl: string | null;
}

function mapGroup(group: {
  id: string;
  name: string;
  description: string | null;
  creator_id: string | null;
  created_at: string;
  updated_at: string;
}): Group {
  return {
    id: group.id,
    name: group.name,
    description: group.description,
    creatorId: group.creator_id,
    createdAt: group.created_at,
    updatedAt: group.updated_at,
  };
}

function mapGroupMember(
  characterId: string,
  character?: {
    name: string;
    avatar_url: string | null;
  } | null,
): GroupMember {
  return {
    userId: characterId,
    name: character?.name || "A character",
    avatarUrl: character?.avatar_url ?? null,
  };
}

async function loadGroup(
  userId: string,
  groupId: string,
): Promise<Group | null> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("groups")
    .select("id, name, description, creator_id, created_at, updated_at")
    .eq("id", groupId)
    .eq("creator_id", userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data ? mapGroup(data) : null;
}

export async function getGroup(
  userId: string,
  groupId: string,
): Promise<Group | null> {
  return loadGroup(userId, groupId);
}

export async function listGroupsForUser(
  userId: string,
): Promise<Group[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("groups")
    .select("id, name, description, creator_id, created_at, updated_at")
    .eq("creator_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    throw error;
  }

  return (data ?? []).map(mapGroup);
}

export async function createGroup(
  userId: string,
  name: string,
  description?: string | null,
): Promise<Group> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("groups")
    .insert({
      name,
      description: description ?? null,
      creator_id: userId,
    })
    .select("id, name, description, creator_id, created_at, updated_at")
    .single();

  if (error || !data) {
    throw error ?? new Error("Could not create the group.");
  }

  return mapGroup(data);
}

export async function listGroupMembers(
  _userId: string,
  groupId: string,
): Promise<GroupMember[]> {
  const supabase = await createClient();

  const { data: memberships, error: membershipError } = await supabase
    .from("group_members")
    .select("character_id")
    .eq("group_id", groupId);

  if (membershipError) {
    throw membershipError;
  }

  if (!memberships?.length) {
    return [];
  }

  const characterIds = memberships.map(
    (membership) => membership.character_id,
  );

  const { data: characters, error: characterError } = await supabase
    .from("characters")
    .select("id, name, avatar_url")
    .in("id", characterIds);

  if (characterError) {
    throw characterError;
  }

  const charactersById = new Map(
    (characters ?? []).map((character) => [
      character.id,
      character,
    ]),
  );

  // Preserve the original group membership order.
  return memberships.map((membership) =>
    mapGroupMember(
      membership.character_id,
      charactersById.get(membership.character_id),
    ),
  );
}

export async function addGroupMember(
  _userId: string,
  groupId: string,
  targetCharacterId: string,
): Promise<GroupMember> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("group_members")
    .insert({
      group_id: groupId,
      character_id: targetCharacterId,
    })
    .select("character_id")
    .single();

  if (error || !data) {
    throw error ?? new Error("Could not add the member.");
  }

  const { data: character, error: characterError } = await supabase
    .from("characters")
    .select("name, avatar_url")
    .eq("id", data.character_id)
    .maybeSingle();

  if (characterError) {
    throw characterError;
  }

  return mapGroupMember(data.character_id, character);
}

export async function removeGroupMember(
  _userId: string,
  groupId: string,
  memberCharacterId: string,
): Promise<boolean> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("group_members")
    .delete()
    .eq("group_id", groupId)
    .eq("character_id", memberCharacterId)
    .select("group_id");

  if (error) {
    throw error;
  }

  return (data ?? []).length > 0;
}
