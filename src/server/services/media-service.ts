
import { randomUUID } from "node:crypto";
import { CHARACTER_IMAGE_MAX_BYTES } from "@/lib/constants";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

const CHARACTER_BUCKET = "character-images";
const GALLERY_BUCKET = "gallery-private";
const SIGNED_URL_EXPIRY_SECONDS = 60 * 30;
const GALLERY_DELETE_TIMEOUT_MS = 15_000;

const BUCKETS = {
  character: CHARACTER_BUCKET,
  gallery: GALLERY_BUCKET,
};

const MIME_EXTENSIONS: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

const EXTENSION_MIME_TYPES: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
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

/**
 * Supports both storage paths and older signed URLs already saved
 * in gallery_items.image_url.
 */
export function getGalleryObjectPath(imagePathOrUrl: string): string {
  if (!imagePathOrUrl.startsWith("http")) {
    return imagePathOrUrl;
  }

  try {
    const url = new URL(imagePathOrUrl);
    const marker = `/object/sign/${GALLERY_BUCKET}/`;
    const markerIndex = url.pathname.indexOf(marker);

    if (markerIndex === -1) {
      throw new MediaError("Invalid gallery image reference.");
    }

    const encodedPath = url.pathname.slice(
      markerIndex + marker.length,
    );

    if (!encodedPath) {
      throw new MediaError("Invalid gallery image reference.");
    }

    return decodeURIComponent(encodedPath);
  } catch (error) {
    if (error instanceof MediaError) {
      throw error;
    }

    throw new MediaError("Invalid gallery image reference.");
  }
}

async function uploadImageBuffer(
  userId: string,
  buffer: Buffer,
  mimeType: string,
  bucket: keyof typeof BUCKETS,
  returnObjectPath = false,
): Promise<string> {
  if (!isSupabaseConfigured()) {
    throw new MediaError("Image storage is not configured yet.", 503);
  }

  const bucketName = BUCKETS[bucket];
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

  const { error } = await supabase.storage
    .from(bucketName)
    .upload(path, buffer, {
      contentType: mimeType,
      cacheControl: "31536000",
      upsert: false,
    });

  if (error) {
    console.error(`Could not upload image to ${bucketName}`, error);
    throw new MediaError("Could not save the image.", 503);
  }

  // Chat messages store the permanent object path, not an expiring URL.
  if (bucket === "gallery" && returnObjectPath) {
    return path;
  }

  if (bucket === "gallery") {
    const { data, error: signedUrlError } = await supabase.storage
      .from(bucketName)
      .createSignedUrl(path, SIGNED_URL_EXPIRY_SECONDS);

    if (signedUrlError || !data) {
      console.error("Could not generate signed URL", signedUrlError);
      throw new MediaError("Could not generate signed URL.", 503);
    }

    return data.signedUrl;
  }

  const { data } = supabase.storage
    .from(bucketName)
    .getPublicUrl(path);

  return data.publicUrl;
}

/**
 * Generates signed URLs for multiple private gallery images.
 *
 * Each input retains its corresponding output position.
 * Missing or inaccessible images return undefined instead of
 * causing an entire conversation to fail.
 */
export async function generateSignedUrls(
  imagePaths: string[],
): Promise<(string | undefined)[]> {
  if (imagePaths.length === 0) {
    return [];
  }

  const normalizedPaths = imagePaths.map((path) => {
    try {
      return getGalleryObjectPath(path);
    } catch (error) {
      console.error("Invalid gallery image path", error);
      return undefined;
    }
  });

  const signedUrls: (string | undefined)[] =
    normalizedPaths.map(() => undefined);

  const validPaths = normalizedPaths
    .map((path, index) => ({ path, index }))
    .filter(
      (item): item is { path: string; index: number } =>
        typeof item.path === "string",
    );

  if (validPaths.length === 0) {
    return signedUrls;
  }

  try {
    const supabase = await createClient();

    const { data, error } = await supabase.storage
      .from(GALLERY_BUCKET)
      .createSignedUrls(
        validPaths.map((item) => item.path),
        SIGNED_URL_EXPIRY_SECONDS,
      );

    if (error) {
      console.error(
        "Could not generate some gallery signed URLs",
        error,
      );
    }

    if (data) {
      for (let i = 0; i < validPaths.length; i++) {
        const result = data[i];

        if (result?.signedUrl && !result.error) {
          signedUrls[validPaths[i].index] = result.signedUrl;
        }
      }
    }

    // Retry failed images individually so one missing object
    // does not prevent other images from receiving signed URLs.
    await Promise.all(
      validPaths.map(async ({ path, index }) => {
        if (signedUrls[index]) {
          return;
        }

        try {
          const {
            data: individualData,
            error: individualError,
          } = await supabase.storage
            .from(GALLERY_BUCKET)
            .createSignedUrl(path, SIGNED_URL_EXPIRY_SECONDS);

          if (individualError || !individualData?.signedUrl) {
            console.warn(
              "Gallery image is unavailable",
              path,
              individualError,
            );
            return;
          }

          signedUrls[index] = individualData.signedUrl;
        } catch (error) {
          console.warn("Could not sign gallery image", path, error);
        }
      }),
    );
  } catch (error) {
    console.error("Gallery signed URL generation failed", error);
  }

  return signedUrls;
}

export async function generateSignedUrl(
  imagePath: string,
): Promise<string> {
  const [signedUrl] = await generateSignedUrls([imagePath]);

  if (!signedUrl) {
    throw new MediaError("Could not generate signed URL.", 503);
  }

  return signedUrl;
}

/**
 * Deletes an image object from the private Gallery bucket.
 * This operation uses its own timeout-enabled Supabase client.
 */
export async function deleteGalleryObject(
  path: string,
): Promise<void> {
  const normalizedPath = getGalleryObjectPath(path);

  const supabase = await createClient({
    requestTimeoutMs: GALLERY_DELETE_TIMEOUT_MS,
  });

  try {
    const { error } = await supabase.storage
      .from(GALLERY_BUCKET)
      .remove([normalizedPath]);

    if (error) {
      console.error("Could not delete gallery image", error);
      throw new MediaError(
        "Could not delete the image from storage.",
        503,
      );
    }
  } catch (error) {
    if (error instanceof MediaError) {
      throw error;
    }

    const isTimeout =
      error instanceof Error &&
      (error.name === "TimeoutError" || error.name === "AbortError");

    console.error("Gallery image storage deletion failed", error);

    throw new MediaError(
      isTimeout
        ? "The storage deletion request timed out. Please try again."
        : "Could not delete the image from storage.",
      503,
    );
  }
}

/**
 * Downloads an image object from the private Gallery bucket.
 */
export async function downloadGalleryObject(
  path: string,
): Promise<{ buffer: Buffer; contentType: string }> {
  const normalizedPath = getGalleryObjectPath(path);
  const supabase = await createClient();

  const { data, error } = await supabase.storage
    .from(GALLERY_BUCKET)
    .download(normalizedPath);

  if (error || !data) {
    console.error("Could not download gallery image", error);
    throw new MediaError("Could not download the image.", 503);
  }

  const buffer = Buffer.from(await data.arrayBuffer());

  const extension = normalizedPath
    .split("/")
    .pop()
    ?.split(".")
    .pop()
    ?.toLowerCase();

  const contentType =
    data.type ||
    (extension ? EXTENSION_MIME_TYPES[extension] : undefined) ||
    "application/octet-stream";

  return { buffer, contentType };
}

export async function uploadCharacterImage(
  userId: string,
  file: File,
): Promise<string> {
  const buffer = Buffer.from(await file.arrayBuffer());

  return uploadImageBuffer(userId, buffer, file.type, "character");
}

export async function uploadGeneratedCharacterImage(
  userId: string,
  base64: string,
  mimeType: string,
): Promise<string> {
  const buffer = Buffer.from(base64, "base64");

  return uploadImageBuffer(userId, buffer, mimeType, "character");
}

export async function uploadGeneratedGalleryImage(
  userId: string,
  base64: string,
  mimeType: string,
): Promise<string> {
  const buffer = Buffer.from(base64, "base64");

  return uploadImageBuffer(userId, buffer, mimeType, "gallery");
}

/**
 * Uploads a generated chat image and returns its permanent private
 * Gallery object path. Use this path when saving the conversation message.
 */
export async function uploadGeneratedGalleryImagePath(
  userId: string,
  base64: string,
  mimeType: string,
): Promise<string> {
  const buffer = Buffer.from(base64, "base64");

  return uploadImageBuffer(
    userId,
    buffer,
    mimeType,
    "gallery",
    true,
  );
}

/** Upload for guests - no Supabase Auth required.
 * The server validates the file and assigns a guest session ownership.
 * Guest images are stored under guest-{sessionId}/ prefix and can be
 * migrated to the user's account when they register.
 */
export async function uploadGuestCharacterImage(
  userId: string | null,
  file: File,
  guestSessionId?: string,
): Promise<{ url: string; guestSessionId: string }> {
  if (!isSupabaseConfigured()) {
    throw new MediaError("Image storage is not configured yet.", 503);
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  const extension = MIME_EXTENSIONS[file.type];

  if (!extension) {
    throw new MediaError("Use a PNG, JPEG or WebP image.", 415);
  }

  if (buffer.length === 0 || buffer.length > CHARACTER_IMAGE_MAX_BYTES) {
    throw new MediaError("Images must be 5 MB or smaller.", 413);
  }

  if (!hasValidSignature(buffer, file.type)) {
    throw new MediaError("That file is not a valid image.", 415);
  }

  const supabase = await createClient();
  const sessionId = guestSessionId ?? randomUUID();
  const path = `guest-${sessionId}/${randomUUID()}.${extension}`;

  const { error } = await supabase.storage
    .from(CHARACTER_BUCKET)
    .upload(path, buffer, {
      contentType: file.type,
      cacheControl: "31536000",
      upsert: false,
    });

  if (error) {
    console.error("Could not upload guest character image", error);
    throw new MediaError("Could not save the image.", 503);
  }

  const { data } = supabase.storage
    .from(CHARACTER_BUCKET)
    .getPublicUrl(path);

  return {
    url: data.publicUrl,
    guestSessionId: sessionId,
  };
}

export { uploadImageBuffer };
