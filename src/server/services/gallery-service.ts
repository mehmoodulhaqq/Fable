
import { createClient } from "@/lib/supabase/server";
import {
  generateSignedUrl,
  generateSignedUrls,
  getGalleryObjectPath,
} from "@/server/services/media-service";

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

  const imagePaths = data.map((item) =>
    getGalleryObjectPath(item.image_url),
  );

  const signedUrls = await generateSignedUrls(imagePaths);

  return data.map((item, index) => ({
    id: item.id,
    imageUrl: signedUrls[index],
    createdAt: item.created_at,
  }));
}

export async function getGalleryItem(
  id: string,
): Promise<GalleryItem | null> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("gallery_items")
    .select("id, image_url, created_at")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data) {
    return null;
  }

  const imagePath = getGalleryObjectPath(data.image_url);

  return {
    id: data.id,
    imageUrl: await generateSignedUrl(imagePath),
    createdAt: data.created_at,
  };
}

export async function addGalleryItem(
  userId: string,
  imageUrl: string,
): Promise<GalleryItem> {
  const supabase = await createClient();

  // Store the object path, not the temporary signed URL.
  const imagePath = getGalleryObjectPath(imageUrl);

  const { data, error } = await supabase
    .from("gallery_items")
    .insert({
      user_id: userId,
      image_url: imagePath,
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
