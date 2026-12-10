import { randomUUID } from "node:crypto";
import { CHARACTER_IMAGE_MAX_BYTES } from "@/lib/constants";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

const BUCKET = "character-images";
const MIME_EXTENSIONS: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

export class MediaError extends Error {
  readonly status: 400 | 413 | 415 | 503;

  constructor(message: string, status: 400 | 413 | 415 | 503 = 400) {
    super(message);
    this.name = "MediaError";
    this.status = status;
  }
}

function hasValidSignature(buffer: Buffer, mimeType: string): boolean {
  if (mimeType === "image/png") {
    return buffer.subarray(0, 8).equals(
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    );
  }

  if (mimeType === "image/jpeg") {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }

  if (mimeType === "image/webp") {
    return (
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }

  return false;
}

async function uploadImageBuffer(
  userId: string,
  buffer: Buffer,
  mimeType: string,
): Promise<string> {
  if (!isSupabaseConfigured()) {
    throw new MediaError("Image storage is not configured yet.", 503);
  }

  const extension = MIME_EXTENSIONS[mimeType];

  if (!extension) {
    throw new MediaError("Use a PNG, JPEG or WebP image.", 415);
  }

  if (buffer.length === 0 || buffer.length > CHARACTER_IMAGE_MAX_BYTES) {
    throw new MediaError("Images must be 5 MB or smaller.", 413);
  }

  if (!hasValidSignature(buffer, mimeType)) {
    throw new MediaError("That file is not a valid image.", 415);
  }

  const supabase = await createClient();
  const path = `${userId}/${randomUUID()}.${extension}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, buffer, {
    contentType: mimeType,
    cacheControl: "31536000",
    upsert: false,
  });

  if (error) {
    console.error("Could not upload a character image", error);

    throw new MediaError("Could not save the image.", 503);
  }

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);

  return data.publicUrl;
}

export async function uploadCharacterImage(
  userId: string,
  file: File,
): Promise<string> {
  const buffer = Buffer.from(await file.arrayBuffer());

  return uploadImageBuffer(userId, buffer, file.type);
}

export async function uploadGeneratedCharacterImage(
  userId: string,
  base64: string,
  mimeType: string,
): Promise<string> {
  const buffer = Buffer.from(base64, "base64");

  return uploadImageBuffer(userId, buffer, mimeType);
}
