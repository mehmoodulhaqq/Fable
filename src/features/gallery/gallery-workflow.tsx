"use client";

import Link from "next/link";
import type { GalleryItem } from "@/server/services/gallery-service";

export function GalleryWorkflow({ items }: { items: GalleryItem[] }) {
  if (items.length === 0) {
    return (
      <p className="text-sm text-muted">No saved images yet.</p>
    );
  }

  return (
    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {items.map((item) => (
        <li key={item.id}>
          <Link
            href={`/gallery/${item.id}`}
            className="block overflow-hidden rounded-xl border border-line bg-surface"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.imageUrl}
              alt="Saved image"
              className="aspect-square w-full object-cover"
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}
