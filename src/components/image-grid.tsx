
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
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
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
              "group relative aspect-[4/5] overflow-hidden rounded-2xl bg-surface-raised outline-none transition-all duration-300",
              "focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
              selected
                ? "ring-2 ring-primary ring-offset-2 ring-offset-background"
                : "ring-1 ring-border/50 hover:-translate-y-1 hover:ring-primary/50 hover:shadow-xl hover:shadow-black/10"
            )}
          >
            <Image
              src={url}
              alt=""
              fill
              sizes="(min-width: 1024px) 220px, (min-width: 640px) 30vw, 45vw"
              unoptimized
              className="object-cover transition-transform duration-500 group-hover:scale-105"
            />

            <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-black/10 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

            {selected && (
              <>
                <div className="absolute inset-0 bg-primary/10" />
                <div className="absolute inset-0 rounded-2xl ring-2 ring-inset ring-primary" />

                <span className="absolute right-2.5 top-2.5 flex size-7 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    className="size-4"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="m5 12 4 4L19 6" />
                  </svg>
                </span>

                <span className="absolute inset-x-2 bottom-2 rounded-full bg-black/55 px-3 py-2 text-xs font-semibold text-white backdrop-blur-md">
                  Selected image
                </span>
              </>
            )}

            {!selected && (
              <span className="absolute bottom-2 left-2 rounded-full bg-black/45 px-2.5 py-1 text-[10px] font-medium text-white opacity-0 backdrop-blur-md transition-opacity group-hover:opacity-100">
                Choose image
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
