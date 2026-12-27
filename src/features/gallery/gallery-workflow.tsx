
"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

import { EmptyState } from "@/components/feedback-states";
import type { GalleryItem } from "@/server/services/gallery-service";

function GalleryImage({ src }: { src: string }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="flex aspect-square flex-col items-center justify-center gap-3 bg-surface-raised p-4 text-muted">
        <div className="flex size-11 items-center justify-center rounded-2xl border border-border bg-background/60">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="size-5"
            aria-hidden="true"
          >
            <rect x="3" y="3" width="18" height="18" rx="3" />
            <path d="m3 16 5-5 4 4 3-3 6 6" />
            <path d="m14 9 2 2" />
          </svg>
        </div>
        <span className="text-center text-xs">Image unavailable</span>
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt="Saved generated image"
      fill
      sizes="(min-width: 1536px) 300px, (min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
      unoptimized
      className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
      onError={() => setFailed(true)}
    />
  );
}

function ImagePlaceholder() {
  return (
    <div className="flex aspect-square flex-col items-center justify-center gap-3 bg-surface-raised p-4 text-muted">
      <div className="flex size-11 items-center justify-center rounded-2xl border border-border bg-background/60">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-5"
          aria-hidden="true"
        >
          <rect x="3" y="3" width="18" height="18" rx="3" />
          <circle cx="8.5" cy="8.5" r="1.5" />
          <path d="m21 15-5-5L5 21" />
        </svg>
      </div>
      <span className="text-center text-xs">No preview available</span>
    </div>
  );
}

export function GalleryWorkflow({ items }: { items: GalleryItem[] }) {
  if (items.length === 0) {
    return (
      <div className="mx-auto w-full max-w-2xl py-8 sm:py-12">
        <EmptyState
          title="No saved images yet"
          description="Create your first image or generate one in a conversation. Your saved images will appear here."
          action={
            <Link
              href="/gallery/create"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/15 transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-4"
                aria-hidden="true"
              >
                <path d="M12 5v14M5 12h14" />
              </svg>
              Create your first image
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
      {items.map((item) => (
        <li key={item.id} className="min-w-0">
          <Link
            href={`/gallery/${item.id}`}
            aria-label={`Open saved image ${item.id}`}
            className="group relative block overflow-hidden rounded-2xl border border-border/70 bg-surface shadow-lg shadow-black/5 transition duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-xl hover:shadow-primary/5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
          >
            <div className="relative aspect-square overflow-hidden bg-surface-raised">
              {item.imageUrl ? (
                <GalleryImage src={item.imageUrl} />
              ) : (
                <ImagePlaceholder />
              )}

              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/55 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
              />

              <div className="pointer-events-none absolute inset-x-0 bottom-0 flex translate-y-2 items-center justify-between gap-2 p-3 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                <span className="truncate text-xs font-medium text-white">
                  Saved image
                </span>

                <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-white/20 bg-black/30 text-white backdrop-blur-md">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="size-4"
                    aria-hidden="true"
                  >
                    <path d="M7 17 17 7M7 7h10v10" />
                  </svg>
                </span>
              </div>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
