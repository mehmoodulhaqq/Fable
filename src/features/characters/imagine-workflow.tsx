"use client";

import Image from "next/image";
import { useState } from "react";

import { saveGeneratedImage } from "./imagine-save";
import { cn } from "@/lib/utils";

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
    <section className="space-y-6 max-w-2xl mx-auto p-6 sm:p-8 lg:p-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Imagine</h1>
        <p className="text-sm text-muted/70">
          Generate variations of the image prompt.
        </p>
      </div>

      <div className="grid gap-4">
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
              <span
                className="absolute inset-x-1.5 bottom-1.5 rounded-full bg-primary px-2 py-1 text-[0.65rem] font-semibold text-primary-contrast"
              >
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
    </section>
  );
}

export function ImageGrid({ images, selectedUrl, onSelect }: { images: string[]; selectedUrl: string | null; onSelect: (url: string) => void }) {
  return (
    <div className="grid gap-2">
      {images.map((url) => (
        <div
          key={url}
          className={cn(
            "relative aspect-square overflow-hidden rounded-xl border border-line bg-surface",
            selectedUrl === url ? "border-primary" : "",
          )}
        >
          <Image
            src={url}
            alt="Generated image"
            fill
            sizes="(min-width: 640px) 160px, 45vw"
            unoptimized
            className="object-cover cursor-pointer"
            onClick={() => onSelect(url)}
          />
          {selectedUrl === url ? (
            <span
              className="absolute inset-x-1.5 bottom-1.5 rounded-full bg-primary px-2 py-1 text-[0.65rem] font-semibold text-primary-contrast"
            >
              Selected
            </span>
          ) : null}
        </div>
      ))}
    </div>
  );
}