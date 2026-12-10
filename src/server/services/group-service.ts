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
    .select("user_id")
    .eq("group_id", groupId);

  if (error) {
    throw error;
  }

  const members: GroupMember[] = [];

  for (const row of data ?? []) {
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("display_name")
      .eq("id", row.user_id)
      .maybeSingle();

    if (profileError) {
      throw profileError;
    }

    members.push({
      userId: row.user_id,
      name: profile?.display_name || "A user",
    });
  }

  return members;
}

export async function addGroupMember(
  userId: string,
  groupId: string,
  targetUserId: string,
): Promise<GroupMember> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("group_members")
    .insert({
      group_id: groupId,
      user_id: targetUserId,
    })
    .select("group_id, user_id")
    .single();

  if (error || !data) {
    throw error ?? new Error("Could not add the member.");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", data.user_id)
    .maybeSingle();

  if (profileError) {
    throw profileError;
  }

  return { userId: data.user_id, name: profile?.display_name || "A user" };
}

export async function removeGroupMember(
  userId: string,
  groupId: string,
  memberUserId: string,
): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("group_members")
    .delete()
    .eq("group_id", groupId)
    .eq("user_id", memberUserId)
    .select("group_id");

  if (error) {
    throw error;
  }

  return (data ?? []).length > 0;
}
