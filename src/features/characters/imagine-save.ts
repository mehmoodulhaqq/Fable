"use server";

import { getCurrentUser } from "@/server/security/authorization";
import { uploadGeneratedCharacterImage } from "@/server/services/media-service";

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

  return { url: await uploadGeneratedCharacterImage(user.id, image, mimeType) };
}
