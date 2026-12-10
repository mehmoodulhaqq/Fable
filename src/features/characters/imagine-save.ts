"use server";

import { getCurrentUser } from "@/server/security/authorization";
import { uploadGeneratedCharacterImage } from "@/server/services/media-service";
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

  const url = await uploadGeneratedCharacterImage(user.id, image, mimeType);
  await addGalleryItem(user.id, url);

  return { url };
}
