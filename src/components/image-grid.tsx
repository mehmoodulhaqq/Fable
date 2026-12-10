"use client";

import Image from "next/image";
import { cn } from "@/lib/utils";

export interface ImageGridProps {
  images: string[];
  selectedUrl: string | null;
  onSelect: (url: string) => void;
}

export function ImageGrid({ images, selectedUrl, onSelect }: ImageGridProps) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {images.map((url, index) => {
        const selected = selectedUrl === url;

        return (
          <button
            key={url}
            type="button"
            aria-pressed={selected}
            aria-label={`Use image ${index + 1}`}
            onClick={() => onSelect(url)}
            className={cn(
              "group relative aspect-square overflow-hidden rounded-xl border-2 bg-surface transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
              selected
                ? "border-primary"
                : "border-transparent hover:border-muted/40",
            )}
          >
            <Image
              src={url}
              alt={`Image option ${index + 1}`}
              fill
              sizes="(min-width: 640px) 160px, 45vw"
              unoptimized
              className="object-cover"
            />
            {selected ? (
              <span className="absolute inset-x-1.5 bottom-1.5 rounded-full bg-primary px-2 py-1 text-[0.65rem] font-semibold text-primary-contrast">
                Selected
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
