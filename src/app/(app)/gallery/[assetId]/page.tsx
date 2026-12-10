import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getGalleryItem } from "@/server/services/gallery-service";

export const instant = false;

export const metadata: Metadata = {
  title: "Saved image",
};

export default async function GalleryItemPage({
  params,
}: PageProps<"/gallery/[assetId]">) {
  const { assetId } = await params;
  const item = await getGalleryItem(assetId);

  if (!item) {
    notFound();
  }

  return (
    <div className="grid gap-5">
      <div className="overflow-hidden rounded-2xl border border-line bg-surface">
        <Image
          src={item.imageUrl}
          alt="Saved image"
          width={640}
          height={480}
          unoptimized
          className="w-full object-cover"
        />
      </div>
    </div>
  );
}
