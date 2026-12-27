
import { createClient } from "@/lib/supabase/server";
import {
  deleteGalleryObject,
  downloadGalleryObject,
  generateSignedUrl,
  generateSignedUrls,
  getGalleryObjectPath,
} from "@/server/services/media-service";

const GALLERY_DATABASE_TIMEOUT_MS = 8_000;

export interface GalleryItem {
  id: string;
  imageUrl: string;
  createdAt: string;
}

export interface GalleryItemDownload {
  buffer: Buffer;
  contentType: string;
  extension: string;
}

function getOwnedGalleryPath(
  imageUrl: string,
  userId: string,
): string {
  const path = getGalleryObjectPath(imageUrl);

  if (!path.startsWith(`${userId}/`)) {
    throw new Error("Invalid Gallery image ownership.");
  }

  return path;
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

  if (!data?.length) {
    return [];
  }

  const imagePaths = data.map((item) =>
    getOwnedGalleryPath(item.image_url, userId),
  );

  const signedUrls = await generateSignedUrls(imagePaths);

  return data.map((item, index) => ({
    id: item.id,
    imageUrl: signedUrls[index] ?? "",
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

export async function addGalleryItems(
  userId: string,
  imageUrls: string[],
): Promise<GalleryItem[]> {
  if (imageUrls.length === 0) {
    return [];
  }

  const supabase = await createClient();

  const imagePaths = imageUrls.map((imageUrl) =>
    getOwnedGalleryPath(imageUrl, userId),
  );

  const { data, error } = await supabase
    .from("gallery_items")
    .insert(
      imagePaths.map((imagePath) => ({
        user_id: userId,
        image_url: imagePath,
      })),
    )
    .select("id, image_url, created_at");

  if (error || !data) {
    throw error ?? new Error("Could not save images to the gallery.");
  }

  const signedUrls = await generateSignedUrls(
    data.map((item) => item.image_url),
  );

  return data.map((item, index) => ({
    id: item.id,
    imageUrl: signedUrls[index] ?? "",
    createdAt: item.created_at,
  }));
}

export async function addGalleryItem(
  userId: string,
  imageUrl: string,
): Promise<GalleryItem> {
  const [item] = await addGalleryItems(userId, [imageUrl]);

  if (!item) {
    throw new Error("Could not save the image to the gallery.");
  }

  return item;
}

export async function deleteGalleryItem(
  userId: string,
  id: string,
): Promise<boolean> {
  const supabase = await createClient({
    requestTimeoutMs: GALLERY_DATABASE_TIMEOUT_MS,
  });

  const { data, error } = await supabase
    .from("gallery_items")
    .select("id, image_url")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data) {
    return false;
  }

  const imagePath = getOwnedGalleryPath(data.image_url, userId);

  // Delete the database record first so a failed Storage cleanup
  // cannot leave a broken image entry in the Gallery.
  const { data: deletedItem, error: deleteError } = await supabase
    .from("gallery_items")
    .delete()
    .eq("id", id)
    .eq("user_id", userId)
    .select("id")
    .maybeSingle();

  if (deleteError) {
    throw deleteError;
  }

  if (!deletedItem) {
    return false;
  }

  // Storage cleanup is best-effort. The Gallery record is already gone.
  try {
    await deleteGalleryObject(imagePath);
  } catch (cleanupError) {
    console.error(
      "Gallery image was removed from the database, but Storage cleanup failed.",
      {
        userId,
        galleryItemId: id,
        error: cleanupError,
      },
    );
  }

  return true;
}

export async function getGalleryItemDownload(
  userId: string,
  id: string,
): Promise<GalleryItemDownload | null> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("gallery_items")
    .select("id, image_url")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data) {
    return null;
  }

  const imagePath = getOwnedGalleryPath(data.image_url, userId);
  const image = await downloadGalleryObject(imagePath);

  const extension = imagePath
    .split("/")
    .pop()
    ?.split(".")
    .pop()
    ?.toLowerCase();

  const supportedExtensions = ["png", "jpg", "jpeg", "webp"];

  if (!extension || !supportedExtensions.includes(extension)) {
    throw new Error("Unsupported Gallery image format.");
  }

  return {
    buffer: image.buffer,
    contentType: image.contentType,
    extension: extension === "jpeg" ? "jpg" : extension,
  };
}
