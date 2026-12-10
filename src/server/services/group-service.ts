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

async function loadGroup(
  userId: string,
  groupId: string,
): Promise<Group | null> {
  const supabase = await createClient();
  const { data: group, error } = await supabase
    .from("groups")
    .select("id, name, description, creator_id, created_at, updated_at")
    .eq("id", groupId)
    .eq("creator_id", userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return group
    ? {
        id: group.id,
        name: group.name,
        description: group.description,
        creatorId: group.creator_id,
        createdAt: group.created_at,
        updatedAt: group.updated_at,
      }
    : null;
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

  return (data ?? []).map((group) => ({
    id: group.id,
    name: group.name,
    description: group.description,
    creatorId: group.creator_id,
    createdAt: group.created_at,
    updatedAt: group.updated_at,
  }));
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

  return {
    id: data.id,
    name: data.name,
    description: data.description,
    creatorId: data.creator_id,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  };
}

export async function listGroupMembers(
  userId: string,
  groupId: string,
): Promise<GroupMember[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("group_members")
    .select("character_id")
    .eq("group_id", groupId);

  if (error) {
    throw error;
  }

  const members: GroupMember[] = [];

  for (const row of data ?? []) {
    const { data: character, error: characterError } = await supabase
      .from("characters")
      .select("name, avatar_url")
      .eq("id", row.character_id)
      .maybeSingle();

    if (characterError) {
      throw characterError;
    }

    members.push({
      userId: row.character_id,
      name: character?.name || "A character",
      avatarUrl: character?.avatar_url ?? null,
    });
  }

  return members;
}

export async function addGroupMember(
  userId: string,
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
    .select("group_id, character_id")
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

  return { userId: data.character_id, name: character?.name || "A character", avatarUrl: character?.avatar_url ?? null };
}

export async function removeGroupMember(
  userId: string,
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
