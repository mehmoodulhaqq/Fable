
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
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
    <main className="relative mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:py-12">
      <div className="pointer-events-none absolute left-1/2 top-0 -z-10 h-72 w-72 -translate-x-1/2 rounded-full bg-primary/10 blur-[120px]" />

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-primary">
            Your collection
          </p>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Saved image
          </h1>
        </div>

        <Link
          href="/gallery"
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-border bg-surface/80 px-5 text-sm font-semibold text-muted backdrop-blur transition-all hover:border-primary/40 hover:bg-surface-raised hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <span aria-hidden="true">←</span>
          Back to Gallery
        </Link>
      </div>

      <section className="overflow-hidden rounded-3xl border border-border/70 bg-surface/80 p-2 shadow-2xl shadow-black/10 backdrop-blur-xl sm:p-4">
        <div className="overflow-hidden rounded-2xl bg-background">
          <Image
            src={item.imageUrl}
            alt="Saved generated image"
            width={640}
            height={480}
            sizes="(min-width: 1024px) 896px, (min-width: 640px) 90vw, 100vw"
            unoptimized
            className="h-auto max-h-[80vh] w-full object-contain"
          />
        </div>
      </section>
    </main>
  );
}
