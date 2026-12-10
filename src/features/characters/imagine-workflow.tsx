"use client";

import Image from "next/image";
import { useState } from "react";

import { EmptyState } from "@/components/feedback-states";

import { saveGeneratedImage } from "./imagine-save";

export interface ImagineImageOption {
  url: string;
  mimeType: string;
}

export function ImagineImageActions({ images }: { images: ImagineImageOption[] }) {
  const [saved, setSaved] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSave(image: ImagineImageOption) {
    if (saving) return;
    setSaving(image.url);
    setError(null);

    try {
      const base64 = image.url.slice(image.url.indexOf(",") + 1);
      const result = await saveGeneratedImage({
        image: base64,
        mimeType: image.mimeType,
      });
      setSaved((current) => ({ ...current, [image.url]: result.url }));
    } catch {
      setError("Could not save this image. Check your connection and try again.");
    } finally {
      setSaving(null);
    }
  }

  if (images.length === 0) {
    return <EmptyState title="No images" description="Try generating a new variation." />;
  }

  return (
    <div className="grid gap-3">
      {images.length > 0 ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3" aria-live="polite">
          {images.map((image, index) => (
            <div key={image.url} className="relative aspect-square overflow-hidden rounded-xl border border-line bg-surface">
              <Image src={image.url} alt={`Generated variation ${index + 1}`} fill sizes="(min-width: 640px) 240px, 45vw" unoptimized className="object-cover" />
              {saved[image.url] ? (
                <span className="absolute inset-x-1.5 bottom-1.5 rounded-full bg-primary px-2 py-1.5 text-sm font-semibold text-primary-contrast">Saved</span>
              ) : (
                <button type="button" onClick={() => void handleSave(image)} disabled={saving !== null} className="absolute inset-x-1.5 bottom-1.5 inline-flex min-h-9 items-center justify-center rounded-full bg-surface px-3 py-1.5 text-sm font-medium text-foreground shadow-sm transition-colors hover:bg-surface-raised disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
                  {saving === image.url ? "Saving…" : `Save variation ${index + 1}`}
                </button>
              )}
            </div>
          ))}
        </div>
      ) : null}

      {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
    </div>
  );
}

export { ImageGrid } from "@/components/image-grid";
