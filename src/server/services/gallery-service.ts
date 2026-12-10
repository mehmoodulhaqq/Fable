import { createClient } from "@/lib/supabase/server";

export interface GalleryItem {
  id: string;
  imageUrl: string;
  createdAt: string;
}

export async function listGalleryItemsForUser(
  userId: string,
): Promise<GalleryItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("gallery_items")
    .select("id, image_url, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    throw error;
  }

  return (data ?? []).map((item) => ({
    id: item.id,
    imageUrl: item.image_url,
    createdAt: item.created_at,
  }));
}

export async function getGalleryItem(id: string): Promise<GalleryItem | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("gallery_items")
    .select("id, image_url, created_at")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data
    ? { id: data.id, imageUrl: data.image_url, createdAt: data.created_at }
    : null;
}

export async function addGalleryItem(
  userId: string,
  imageUrl: string,
): Promise<GalleryItem> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("gallery_items")
    .insert({
      user_id: userId,
      image_url: imageUrl,
    })
    .select("id, image_url, created_at")
    .single();

  if (error || !data) {
    throw error ?? new Error("Could not save the image to the gallery.");
  }

  return {
    id: data.id,
    imageUrl: data.image_url,
    createdAt: data.created_at,
  };
}
