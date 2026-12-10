"use client";

import Link from "next/link";
import type { GalleryItem } from "@/server/services/gallery-service";

export function GalleryWorkflow({ items }: { items: GalleryItem[] }) {
  if (items.length === 0) {
    return <p className="p-6 text-sm text-muted-foreground">No saved images yet.</p>;
  }

  return (
    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {items.map((item) => {
        const isLink = !!item.imageUrl;
        return (
          <li key={item.id} className="rounded-lg overflow-hidden shadow-sm">
            {isLink ? (
              <Link
                href={`/gallery/${item.id}`}
                className="transition-colors hover:opacity-90"
              >
                <img
                  src={item.imageUrl}
                  alt="Saved image"
                  className="aspect-[4/3] w-full object-cover rounded-lg"
                />
              </Link>
            ) : (
              <div
                className="aspect-[4/3] bg-surface/50 flex items-center justify-center rounded-lg"
              >
                <span className="text-muted-foreground text-sm">
                  No preview
                </span>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}