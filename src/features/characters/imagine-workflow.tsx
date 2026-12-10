"use client";

import Image from "next/image";
import { useState } from "react";
import { saveGeneratedImage } from "./imagine-save";

export interface ImagineImageOption {
  url: string;
  mimeType: string;
}

export function ImagineImageActions({ images }: { images: ImagineImageOption[] }) {
  const [saved, setSaved] = useState<Record<string, string>>({});

  async function handleSave(image: ImagineImageOption) {
    const base64 = image.url.slice(image.url.indexOf(",") + 1);
    const result = await saveGeneratedImage({ image: base64, mimeType: image.mimeType });
    setSaved((current) => ({ ...current, [image.url]: result.url }));
  }

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {images.map((image) => (
        <div
          key={image.url}
          className="relative aspect-square overflow-hidden rounded-xl border border-line bg-surface"
        >
          <Image
            src={image.url}
            alt="Generated image"
            fill
            sizes="(min-width: 640px) 160px, 45vw"
            unoptimized
            className="object-cover"
          />
          {saved[image.url] ? (
            <span className="absolute inset-x-1.5 bottom-1.5 rounded-full bg-primary px-2 py-1 text-[0.65rem] font-semibold text-primary-contrast">
              Saved
            </span>
          ) : (
            <button
              type="button"
              onClick={() => void handleSave(image)}
              className="absolute inset-x-1.5 bottom-1.5 rounded-full bg-surface px-2 py-1 text-[0.65rem] font-medium text-foreground"
            >
              Save
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
