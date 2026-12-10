"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

import { EmptyState } from "@/components/feedback-states";
import type { GalleryItem } from "@/server/services/gallery-service";

function GalleryImage({ src }: { src: string }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return <div className="flex aspect-square items-center justify-center bg-surface p-4 text-sm text-muted">Image unavailable</div>;
  }

  return <Image src={src} alt="Saved generated image" fill sizes="(min-width: 1536px) 300px, (min-width: 1024px) 30vw, (min-width: 640px) 45vw, 45vw" unoptimized className="aspect-square object-cover transition-opacity hover:opacity-90" onError={() => setFailed(true)} />;
}

export function GalleryWorkflow({ items }: { items: GalleryItem[] }) {
  if (items.length === 0) {
    return <EmptyState title="No saved images yet" description="Generate an image with Imagine or save a character variation to see it here." />;
  }

  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
      {items.map((item) => (
        <li key={item.id} className="min-w-0 overflow-hidden rounded-xl border border-line bg-surface">
          {item.imageUrl ? (
            <Link href={`/gallery/${item.id}`} className="relative block aspect-square overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary" aria-label={`Open saved image ${item.id}`}><GalleryImage src={item.imageUrl} /></Link>
          ) : (
            <div className="flex aspect-square items-center justify-center bg-surface p-4 text-sm text-muted">No preview</div>
          )}
        </li>
      ))}
    </ul>
  );
}
