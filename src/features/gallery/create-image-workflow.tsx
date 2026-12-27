
"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type FormEvent } from "react";

import { Button, TextArea } from "@/components/form-controls";

type Orientation = "portrait" | "landscape";

interface GeneratedImage {
  url: string;
}

interface GenerateResponse {
  images?: GeneratedImage[];
  error?: string;
}

export function CreateImageWorkflow() {
  const [prompt, setPrompt] = useState("");
  const [orientation, setOrientation] =
    useState<Orientation>("portrait");
  const [images, setImages] = useState<GeneratedImage[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [hasGenerated, setHasGenerated] = useState(false);

  const expectedCount = orientation === "portrait" ? 4 : 2;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const cleanPrompt = prompt.trim();

    if (cleanPrompt.length < 10) {
      setError("Please describe your image in at least 10 characters.");
      return;
    }

    if (cleanPrompt.length > 1800) {
      setError("Your prompt must be 1800 characters or fewer.");
      return;
    }

    setLoading(true);
    setError("");
    setImages([]);
    setHasGenerated(false);

    try {
      const response = await fetch("/api/images", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "generate-gallery",
          prompt: cleanPrompt,
          orientation,
        }),
      });

      const result = (await response.json()) as GenerateResponse;

      if (!response.ok) {
        throw new Error(
          result.error || "Could not generate your images. Please try again.",
        );
      }

      if (!result.images || result.images.length === 0) {
        throw new Error("The image service did not return any images.");
      }

      setImages(result.images);
      setHasGenerated(true);
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  function handleCreateAnother() {
    setImages([]);
    setHasGenerated(false);
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="grid gap-8">
      <form onSubmit={handleSubmit} className="grid gap-7">
        <div className="grid gap-3">
          <div>
            <h2 className="text-sm font-bold text-foreground">
              Choose your image format
            </h2>
            <p className="mt-1 text-xs text-muted">
              Select the composition you want to create.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setOrientation("portrait")}
              disabled={loading}
              aria-pressed={orientation === "portrait"}
              className={`group flex items-center gap-4 rounded-2xl border p-4 text-left transition-all ${
                orientation === "portrait"
                  ? "border-primary bg-primary/5 shadow-sm shadow-primary/5"
                  : "border-border bg-background/40 hover:border-primary/40"
              }`}
            >
              <div className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-surface-raised">
                <div
                  className={`h-10 w-7 rounded-md border-2 transition-colors ${
                    orientation === "portrait"
                      ? "border-primary bg-primary/10"
                      : "border-muted/50"
                  }`}
                />
              </div>

              <div className="min-w-0 flex-1">
                <span className="block text-sm font-bold text-foreground">
                  Portrait
                </span>
                <span className="mt-1 block text-xs text-muted">
                  Vertical composition · 4 variations
                </span>
              </div>

              <span
                className={`flex size-5 shrink-0 items-center justify-center rounded-full border ${
                  orientation === "portrait"
                    ? "border-primary bg-primary text-primary-contrast"
                    : "border-border"
                }`}
              >
                {orientation === "portrait" && (
                  <span className="size-1.5 rounded-full bg-current" />
                )}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setOrientation("landscape")}
              disabled={loading}
              aria-pressed={orientation === "landscape"}
              className={`group flex items-center gap-4 rounded-2xl border p-4 text-left transition-all ${
                orientation === "landscape"
                  ? "border-primary bg-primary/5 shadow-sm shadow-primary/5"
                  : "border-border bg-background/40 hover:border-primary/40"
              }`}
            >
              <div className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-surface-raised">
                <div
                  className={`h-7 w-10 rounded-md border-2 transition-colors ${
                    orientation === "landscape"
                      ? "border-primary bg-primary/10"
                      : "border-muted/50"
                  }`}
                />
              </div>

              <div className="min-w-0 flex-1">
                <span className="block text-sm font-bold text-foreground">
                  Landscape
                </span>
                <span className="mt-1 block text-xs text-muted">
                  Horizontal composition · 2 variations
                </span>
              </div>

              <span
                className={`flex size-5 shrink-0 items-center justify-center rounded-full border ${
                  orientation === "landscape"
                    ? "border-primary bg-primary text-primary-contrast"
                    : "border-border"
                }`}
              >
                {orientation === "landscape" && (
                  <span className="size-1.5 rounded-full bg-current" />
                )}
              </span>
            </button>
          </div>
        </div>

        <div className="grid gap-3">
          <div>
            <h2 className="text-sm font-bold text-foreground">
              Describe your image
            </h2>
            <p className="mt-1 text-xs text-muted">
              Include the subject, environment, mood, lighting, and visual
              style.
            </p>
          </div>

          <TextArea
            label="Image prompt"
            visuallyHiddenLabel
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            placeholder="A mysterious castle standing on a mountain above the clouds, dramatic sunset lighting, cinematic fantasy artwork..."
            rows={6}
            maxLength={1800}
            disabled={loading}
          />

          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-muted">
              Be descriptive for better results.
            </p>
            <span className="text-xs tabular-nums text-muted">
              {prompt.length}/1800
            </span>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-danger/20 bg-danger/5 px-4 py-3 text-sm text-danger"
          >
            {error}
          </div>
        )}

        <div className="flex flex-col gap-3 border-t border-border/70 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted">
  {orientation === "portrait"
    ? "4 variations"
    : "2 variations"}{" "}
  will be generated and saved to your Gallery.
</p>

          <Button
            type="submit"
            size="lg"
            loading={loading}
            disabled={loading || prompt.trim().length < 10}
            className="w-full sm:w-auto"
          >
            {loading ? "Creating images..." : "Generate images"}
          </Button>
        </div>
      </form>

      {loading && (
        <section
          aria-live="polite"
          className="grid gap-4 border-t border-border/70 pt-7"
        >
          <div>
            <h2 className="text-lg font-bold text-foreground">
              Creating your images
            </h2>
            <p className="mt-1 text-sm text-muted">
              This can take a little while. Keep this page open.
            </p>
          </div>

          <div
            className={`grid gap-4 ${
              orientation === "portrait"
                ? "grid-cols-2 sm:grid-cols-4"
                : "grid-cols-1 sm:grid-cols-2"
            }`}
          >
            {Array.from({ length: expectedCount }).map((_, index) => (
              <div
                key={index}
                className={`animate-pulse rounded-2xl bg-surface-raised ${
                  orientation === "portrait"
                    ? "aspect-[3/4]"
                    : "aspect-[4/3]"
                }`}
              />
            ))}
          </div>
        </section>
      )}

      {images.length > 0 && (
        <section className="grid gap-5 border-t border-border/70 pt-7">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
                <span className="size-1.5 rounded-full bg-primary" />
                Creation complete
              </div>

              <h2 className="text-xl font-bold tracking-tight text-foreground">
                Your generated images
              </h2>

              <p className="mt-1 text-sm text-muted">
                {images.length} {images.length === 1 ? "image has" : "images have"}{" "}
                been saved to your Gallery.
              </p>
            </div>

            <Link
              href="/gallery"
              className="inline-flex min-h-10 items-center justify-center rounded-xl border border-border bg-surface px-4 text-sm font-semibold text-foreground transition-colors hover:border-primary/40 hover:bg-surface-raised"
            >
              View Gallery
            </Link>
          </div>

          <div
            className={`grid gap-4 ${
              orientation === "portrait"
                ? "grid-cols-2 sm:grid-cols-4"
                : "grid-cols-1 sm:grid-cols-2"
            }`}
          >
            {images.map((image, index) => (
              <a
                key={`${image.url}-${index}`}
                href={image.url}
                target="_blank"
                rel="noreferrer"
                aria-label={`Open generated image ${index + 1}`}
                className={`group relative block overflow-hidden rounded-2xl border border-border bg-surface ${
                  orientation === "portrait"
                    ? "aspect-[3/4]"
                    : "aspect-[4/3]"
                }`}
              >
                <Image
                  src={image.url}
                  alt={`Generated image ${index + 1}`}
                  fill
                  unoptimized
                  sizes={
                    orientation === "portrait"
                      ? "(max-width: 640px) 50vw, 25vw"
                      : "(max-width: 640px) 100vw, 50vw"
                  }
                  className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                />

                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/65 to-transparent px-3 pb-3 pt-10 text-xs font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100">
                  Open image
                </span>
              </a>
            ))}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Button
              type="button"
              variant="secondary"
              onClick={handleCreateAnother}
              className="w-full sm:w-auto"
            >
              Create another image
            </Button>

            <Link
              href="/gallery"
              className="inline-flex min-h-11 items-center justify-center rounded-xl px-5 text-sm font-semibold text-muted transition-colors hover:bg-surface-raised hover:text-foreground"
            >
              Back to Gallery
            </Link>
          </div>
        </section>
      )}

      {hasGenerated && images.length === 0 && !loading && (
        <p className="text-sm text-muted">
          No images were returned. Please try again.
        </p>
      )}
    </div>
  );
}
