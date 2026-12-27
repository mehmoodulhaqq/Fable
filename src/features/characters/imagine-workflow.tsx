
"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

import { EmptyState } from "@/components/feedback-states";

import { saveGeneratedImage } from "./imagine-save";

export interface ImagineImageOption {
  url: string;
  mimeType: string;
}

type SaveStatus = "saving" | "saved" | "error";

export function ImagineImageActions({
  images,
}: {
  images: ImagineImageOption[];
}) {
  const [statuses, setStatuses] = useState<Record<string, SaveStatus>>({});
  const [errors, setErrors] = useState<string | null>(null);
  const attemptedImages = useRef(new Set<string>());

  async function saveImage(image: ImagineImageOption) {
    if (attemptedImages.current.has(image.url)) return;

    attemptedImages.current.add(image.url);

    setStatuses((current) => ({
      ...current,
      [image.url]: "saving",
    }));

    try {
      const separatorIndex = image.url.indexOf(",");

      if (separatorIndex === -1) {
        throw new Error("Invalid generated image.");
      }

      const base64 = image.url.slice(separatorIndex + 1);

      await saveGeneratedImage({
        image: base64,
        mimeType: image.mimeType,
      });

      setStatuses((current) => ({
        ...current,
        [image.url]: "saved",
      }));
    } catch {
      attemptedImages.current.delete(image.url);

      setStatuses((current) => ({
        ...current,
        [image.url]: "error",
      }));

      setErrors(
        "Some images could not be saved to Gallery. You can retry them below.",
      );
    }
  }

  useEffect(() => {
    for (const image of images) {
      if (!attemptedImages.current.has(image.url)) {
        void saveImage(image);
      }
    }
  }, [images]);

  if (images.length === 0) {
    return (
      <div className="rounded-3xl border border-white/[0.08] bg-[#111827]/70 p-6">
        <EmptyState
          title="No images"
          description="Try generating a new variation."
        />
      </div>
    );
  }

  return (
    <section className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-300">
            Your creations
          </p>
          <h2 className="mt-1 text-lg font-semibold tracking-tight text-white">
            Generated images
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Your generated images are automatically saved to your private
            Gallery.
          </p>
        </div>

        <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-300">
          {images.length} {images.length === 1 ? "image" : "images"}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {images.map((image, index) => {
          const status = statuses[image.url];

          return (
            <article
              key={image.url}
              className="group relative isolate aspect-square overflow-hidden rounded-2xl border border-white/10 bg-[#0b1220] shadow-lg shadow-black/20"
            >
              <Image
                src={image.url}
                alt={`Generated variation ${index + 1}`}
                fill
                sizes="(min-width: 640px) 240px, 45vw"
                unoptimized
                className="object-cover"
              />

              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/5 to-black/20" />

              <div className="absolute left-3 top-3">
                <span className="rounded-full border border-white/15 bg-black/40 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-white/90 backdrop-blur-md">
                  Variation {index + 1}
                </span>
              </div>

              <div className="absolute inset-x-2 bottom-2">
                {status === "saved" ? (
                  <div className="flex min-h-10 items-center justify-center gap-2 rounded-xl border border-emerald-300/25 bg-emerald-400/15 px-3 py-2 text-xs font-semibold text-emerald-200 shadow-lg backdrop-blur-xl">
                    <span aria-hidden="true">✓</span>
                    Saved to Gallery
                  </div>
                ) : status === "error" ? (
                  <button
                    type="button"
                    onClick={() => void saveImage(image)}
                    className="flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-red-300/25 bg-red-500/20 px-3 py-2 text-xs font-semibold text-red-100 shadow-lg backdrop-blur-xl hover:bg-red-500/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-300"
                  >
                    Retry saving
                  </button>
                ) : (
                  <div
                    role="status"
                    className="flex min-h-10 items-center justify-center gap-2 rounded-xl border border-white/15 bg-black/55 px-3 py-2 text-xs font-semibold text-white shadow-lg backdrop-blur-xl"
                  >
                    <span className="size-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    Saving to Gallery…
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {errors ? (
        <p
          role="status"
          className="rounded-xl border border-red-400/20 bg-red-400/[0.07] px-4 py-3 text-xs leading-relaxed text-red-300"
        >
          {errors}
        </p>
      ) : null}
    </section>
  );
}

export { ImageGrid } from "@/components/image-grid";
