import { createClient } from "@/lib/supabase/server";
import { generateSignedUrl } from "@/server/services/media-service";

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

  if (!data || data.length === 0) {
    return [];
  }

  // Generate signed URLs for private gallery images
  const signedUrls: string[] = [];
  for (const item of data) {
    signedUrls.push(await generateSignedUrl(item.image_url));
  }

  const items = data.map((item, i) => ({
    id: item.id,
    imageUrl: signedUrls[i],
    createdAt: item.created_at,
  }));

  return items;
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

  if (data) {
    return {
      id: data.id,
      imageUrl: await generateSignedUrl(data.image_url),
      createdAt: data.created_at,
    };
  }

  return null;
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
    imageUrl: await generateSignedUrl(data.image_url),
    createdAt: data.created_at,
  };
}
