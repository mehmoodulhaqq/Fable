"use server";

import { getCurrentUser } from "@/server/security/authorization";
import { uploadImageBuffer } from "@/server/services/media-service";
import { addGalleryItem } from "@/server/services/gallery-service";

export interface SaveGeneratedImageInput {
  image: string;
  mimeType: string;
}

export async function saveGeneratedImage({
  image,
  mimeType,
}: SaveGeneratedImageInput): Promise<{ url: string }> {
  const user = await getCurrentUser().catch(() => null);

  if (!user) {
    throw new Error("Sign in required.");
  }

  // Upload to gallery-private bucket with signed URL
  const url = await uploadImageBuffer(user.id, await Buffer.from(image, "base64"), mimeType, "gallery");
  await addGalleryItem(user.id, url);

  return { url };
}
