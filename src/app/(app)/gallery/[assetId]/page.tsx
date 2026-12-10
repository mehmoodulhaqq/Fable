import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { getGalleryItem } from "@/server/services/gallery-service";

export const instant = false;

export const metadata: Metadata = { title: "Saved image" };

export default async function GalleryItemPage({ params }: PageProps<"/gallery/[assetId]">) {
  const { assetId } = await params;
  const item = await getGalleryItem(assetId);
  if (!item) notFound();

  return (
    <div className="mx-auto grid max-w-4xl gap-4">
      <Link href="/gallery" className="inline-flex min-h-11 w-fit items-center rounded-full px-3 text-sm font-medium text-muted transition-colors hover:bg-surface hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">← Back to Gallery</Link>
      <div className="overflow-hidden rounded-2xl border border-line bg-surface">
        <Image src={item.imageUrl} alt="Saved generated image" width={640} height={480} sizes="(min-width: 768px) 768px, 100vw" unoptimized className="h-auto w-full object-contain" />
      </div>
    </div>
  );
}
