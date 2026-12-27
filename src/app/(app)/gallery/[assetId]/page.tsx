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
        <a
          href={item.imageUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Open full-size image in a new tab"
          className="group relative block h-[80vh] min-h-80 max-h-[900px] overflow-hidden rounded-2xl bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <Image
            src={item.imageUrl}
            alt="Saved generated image"
            fill
            sizes="(min-width: 1024px) 896px, (min-width: 640px) 90vw, 100vw"
            className="object-contain transition-transform duration-300 group-hover:scale-[1.01]"
          />

          <span className="pointer-events-none absolute bottom-4 right-4 rounded-full border border-white/10 bg-black/60 px-3 py-2 text-xs font-medium text-white opacity-0 backdrop-blur transition-opacity group-hover:opacity-100">
            Open full-size image
          </span>
        </a>
      </section>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
        <form action="/api/images" method="POST">
          <input type="hidden" name="action" value="download-gallery" />
          <input type="hidden" name="id" value={item.id} />

          <a
            href={item.imageUrl}
            download={`fable-image-${item.id}.png`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-contrast transition-all hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-4"
            >
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <path d="m7 10 5 5 5-5" />
              <path d="M12 15V3" />
            </svg>
            Download Image
          </a>
        </form>

        <Link
          href="/gallery"
          className="inline-flex min-h-11 items-center justify-center rounded-full border border-border bg-surface px-6 text-sm font-semibold text-muted transition-colors hover:border-primary/40 hover:bg-surface-raised hover:text-foreground"
        >
          Back to Gallery
        </Link>
      </div>
    </main>
  );
}