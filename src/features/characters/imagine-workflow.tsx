
"use client";

import Image from "next/image";
import { useState } from "react";

import { EmptyState } from "@/components/feedback-states";

import { saveGeneratedImage } from "./imagine-save";

export interface ImagineImageOption {
  url: string;
  mimeType: string;
}

export function ImagineImageActions({
  images,
}: {
  images: ImagineImageOption[];
}) {
  const [saved, setSaved] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSave(image: ImagineImageOption) {
    if (saving) return;

    setSaving(image.url);
    setError(null);

    try {
      const base64 = image.url.slice(image.url.indexOf(",") + 1);

      const result = await saveGeneratedImage({
        image: base64,
        mimeType: image.mimeType,
      });

      setSaved((current) => ({
        ...current,
        [image.url]: result.url,
      }));
    } catch {
      setError("Could not save this image. Check your connection and try again.");
    } finally {
      setSaving(null);
    }
  }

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
            Save the variations you want to keep in your private gallery.
          </p>
        </div>

        <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-300">
          {images.length} {images.length === 1 ? "image" : "images"}
        </span>
      </div>

      <div
        className="grid grid-cols-2 gap-3 sm:grid-cols-3"
        aria-live="polite"
      >
        {images.map((image, index) => {
          const isSaved = Boolean(saved[image.url]);
          const isSaving = saving === image.url;

          return (
            <article
              key={image.url}
              className="group relative isolate aspect-square overflow-hidden rounded-2xl border border-white/10 bg-[#0b1220] shadow-lg shadow-black/20 transition-all duration-300 hover:-translate-y-1 hover:border-cyan-400/30 hover:shadow-xl hover:shadow-cyan-950/20"
            >
              <Image
                src={image.url}
                alt={`Generated variation ${index + 1}`}
                fill
                sizes="(min-width: 640px) 240px, 45vw"
                unoptimized
                className="object-cover transition-transform duration-700 group-hover:scale-105"
              />

              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/5 to-black/20" />

              <div className="absolute left-3 top-3">
                <span className="rounded-full border border-white/15 bg-black/40 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-white/90 backdrop-blur-md">
                  Variation {index + 1}
                </span>
              </div>

              {isSaved ? (
                <div className="absolute inset-x-2 bottom-2">
                  <div className="flex min-h-10 items-center justify-center gap-2 rounded-xl border border-emerald-300/25 bg-emerald-400/15 px-3 py-2 text-xs font-semibold text-emerald-200 shadow-lg backdrop-blur-xl">
                    <span aria-hidden="true">✓</span>
                    Saved to gallery
                  </div>
                </div>
              ) : (
                <div className="absolute inset-x-2 bottom-2">
                  <button
                    type="button"
                    onClick={() => void handleSave(image)}
                    disabled={saving !== null}
                    aria-label={
                      isSaving
                        ? `Saving variation ${index + 1}`
                        : `Save variation ${index + 1} to gallery`
                    }
                    className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-black/55 px-3 py-2 text-xs font-semibold text-white shadow-lg backdrop-blur-xl transition-all hover:border-cyan-300/40 hover:bg-cyan-500/25 hover:text-cyan-100 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 focus-visible:ring-offset-black"
                  >
                    {isSaving ? (
                      <>
                        <span className="size-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                        Saving…
                      </>
                    ) : (
                      <>
                        <span aria-hidden="true">↓</span>
                        Save to gallery
                      </>
                    )}
                  </button>
                </div>
              )}
            </article>
          );
        })}
      </div>

      {error ? (
        <p
          role="alert"
          className="rounded-xl border border-red-400/20 bg-red-400/[0.07] px-4 py-3 text-xs leading-relaxed text-red-300"
        >
          {error}
        </p>
      ) : null}
    </section>
  );
}

export { ImageGrid } from "@/components/image-grid";
